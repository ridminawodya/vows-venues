from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from notifications_app.models import Notification
from vendors.models import Notification as VendorNotification
from wedding_services.models import ServiceCategory
from wedding_services.views import get_active_couple

from . import matching
from .models import ChecklistItem, ChecklistRequest, Engagement, Milestone
from .serializers import EngagementSerializer, _full_name

# Platform commission taken out of each payment before the rest is queued
# as the vendor's payout — see _split_commission. Lower on the advance
# (a deposit) than on the balance (the real revenue event).
ADVANCE_COMMISSION_FRACTION = Decimal("0.05")
BALANCE_COMMISSION_FRACTION = Decimal("0.10")


def _my_agent(request):
    from vendors.models import ServiceAgent
    return ServiceAgent.objects.filter(user=request.user).first()


def _require_participant(request, engagement):
    """Couple member, the matched vendor, or staff may view/act on an engagement."""
    couple = engagement.couple
    is_couple_member = couple.has_user(request.user)
    is_agent = engagement.agent.user_id == request.user.id
    is_staff = request.user.role in ("subadmin", "admin")
    if not (is_couple_member or is_agent or is_staff):
        raise PermissionDenied("You are not part of this engagement.")
    return is_couple_member, is_agent, is_staff


def _notify_couple(engagement, title, body):
    """Both partners see the same engagement (couple-scoped, not per-user —
    see EngagementListView), so a vendor-side update notifies both of them,
    not just whoever happens to be looking at the page."""
    couple = engagement.couple
    for member in (couple.user_one, couple.user_two):
        Notification.objects.create(
            user=member, notification_type="engagement", title=title, body=body,
        )


def _expire_stale_holds():
    """No Celery/cron is actually wired up in this project, so a 72h
    pencil-booking hold is expired lazily on read instead of by a
    background job — every view that cares about hold state calls this
    first. Cheap: a single UPDATE, no result set materialized."""
    Engagement.objects.filter(
        status=Engagement.STATUS_HELD, hold_expires_at__lte=timezone.now(),
    ).update(status=Engagement.STATUS_EXPIRED)


def _split_commission(amount, fraction):
    commission = (amount * fraction).quantize(Decimal("0.01"))
    return commission, amount - commission


def _package_is_held(package_id, exclude_engagement_id=None):
    qs = Engagement.objects.filter(
        package_id=package_id,
        status=Engagement.STATUS_HELD,
        hold_expires_at__gt=timezone.now(),
    )
    if exclude_engagement_id:
        qs = qs.exclude(pk=exclude_engagement_id)
    return qs.exists()


class HeldPackagesView(APIView):
    """GET /api/engagements/held-packages/?category_id=<id>
    Package IDs currently under an active (unexpired) pencil-booking hold —
    the only thing a couple can't do with a held package is request or
    pencil-book it themselves; browsing still shows it, just disabled."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        _expire_stale_holds()
        qs = Engagement.objects.filter(
            status=Engagement.STATUS_HELD, hold_expires_at__gt=timezone.now(),
        )
        category_id = request.query_params.get("category_id")
        if category_id:
            qs = qs.filter(category_id=category_id)
        return Response({"held_package_ids": list(qs.values_list("package_id", flat=True))})


class RequestPackageView(APIView):
    """POST /api/engagements/request-package/  { category_id, package_id, customization_notes? }
    The couple picks a specific vendor package and asks for it (with
    optional customization notes) — this replaces vendor auto-matching.
    Nothing is priced yet; the vendor sends a final offer next (see
    SendOfferView)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from vendors.models import ServicePackage

        _expire_stale_holds()

        couple = get_active_couple(request.user)
        if not couple:
            return Response({"detail": "You need a matched, confirmed partner first."}, status=400)

        category = get_object_or_404(ServiceCategory, pk=request.data.get("category_id"))
        package = get_object_or_404(ServicePackage, pk=request.data.get("package_id"), status="approved")

        if _package_is_held(package.id):
            return Response({"detail": "This package is currently on hold by another couple."}, status=409)

        existing = Engagement.objects.filter(couple=couple, category=category).first()
        if existing:
            if existing.status in (Engagement.STATUS_CANCELLED, Engagement.STATUS_EXPIRED):
                existing.delete()
            else:
                return Response({"detail": "You already have an active request in this category.", "engagement_id": existing.id}, status=400)

        with transaction.atomic():
            engagement = Engagement.objects.create(
                couple=couple, category=category, agent=package.agent, package=package,
                customization_notes=(request.data.get("customization_notes") or "").strip(),
                status=Engagement.STATUS_REQUESTED,
            )
            VendorNotification.objects.create(
                vendor=package.agent,
                title="New package request",
                message=f"{couple} requested your package '{package.name}' for {category.label}.",
            )

        return Response(EngagementSerializer(engagement).data, status=status.HTTP_201_CREATED)


class SendOfferView(APIView):
    """POST /api/engagements/<id>/send-offer/  { final_price, timeline_days?, offer_notes? }
    Vendor-only. Finalizes the price for this specific request (may differ
    from the package's base price to account for the couple's
    customization notes) and starts the milestone/checklist timeline —
    nothing is payable before this happens."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        engagement = get_object_or_404(Engagement, pk=pk)
        _, is_agent, is_staff = _require_participant(request, engagement)
        if not (is_agent or is_staff):
            raise PermissionDenied("Only the matched vendor can send an offer.")
        if engagement.status != Engagement.STATUS_REQUESTED:
            return Response({"detail": "This request already has an offer, or is no longer open."}, status=400)

        try:
            final_price = Decimal(str(request.data.get("final_price")))
            if final_price <= 0:
                raise InvalidOperation
        except (InvalidOperation, TypeError):
            return Response({"detail": "A valid final_price is required."}, status=400)

        timeline_days = request.data.get("timeline_days")

        with transaction.atomic():
            engagement.offer_notes = (request.data.get("offer_notes") or "").strip()
            if timeline_days:
                engagement.timeline_days = int(timeline_days)
            engagement.compute_totals(final_price)
            engagement.status = Engagement.STATUS_OFFERED
            engagement.save()

            vendor_category = matching.vendor_category_for(engagement.category.label) or engagement.agent.category
            template = matching.milestones_for(vendor_category, engagement.timeline_days)
            Milestone.objects.bulk_create([
                Milestone(engagement=engagement, title=title, order=i, due_offset_days=offset)
                for i, (title, offset) in enumerate(template)
            ])

            ChecklistItem.objects.bulk_create([
                ChecklistItem(
                    engagement=engagement, title="Pay the advance payment",
                    kind=ChecklistItem.KIND_PAYMENT_ADVANCE, responsible=ChecklistItem.RESPONSIBLE_COUPLE,
                ),
                ChecklistItem(
                    engagement=engagement, title="Pay the remaining balance",
                    kind=ChecklistItem.KIND_PAYMENT_BALANCE, responsible=ChecklistItem.RESPONSIBLE_COUPLE,
                ),
                ChecklistItem(
                    engagement=engagement, title=f"Share your {engagement.category.label.lower()} requirements with {engagement.agent.name}",
                    kind=ChecklistItem.KIND_TASK, responsible=ChecklistItem.RESPONSIBLE_COUPLE,
                    requires_details=True,
                ),
            ])

        _notify_couple(
            engagement,
            title=f"{engagement.agent.name} sent you an offer",
            body=f"LKR {engagement.total_amount} for {engagement.category.label} — review it in Your Vendors.",
        )
        return Response(EngagementSerializer(engagement).data)


class PencilBookView(APIView):
    """POST /api/engagements/<id>/pencil-book/
    Couple-only. Places a 72h exclusive hold on the offer — no payment
    yet, but no one else can request/hold the same package until it
    expires or they cancel/pay."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        from datetime import timedelta

        _expire_stale_holds()

        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, _, _ = _require_participant(request, engagement)
        if not is_couple_member:
            raise PermissionDenied("Only the couple can pencil-book.")
        if engagement.status != Engagement.STATUS_OFFERED:
            return Response({"detail": "This offer can't be held right now."}, status=400)
        if _package_is_held(engagement.package_id, exclude_engagement_id=engagement.id):
            return Response({"detail": "This package is currently on hold by another couple."}, status=409)

        engagement.status = Engagement.STATUS_HELD
        engagement.hold_expires_at = timezone.now() + timedelta(hours=matching.HOLD_DURATION_HOURS)
        engagement.save()
        return Response(EngagementSerializer(engagement).data)


class CancelRequestView(APIView):
    """POST /api/engagements/<id>/cancel/
    Couple-only. Withdraws a pending request, declines an offer, or cancels
    a pencil-booking hold — valid any time before a payment is made. Hard
    deletes (cascading Milestones/ChecklistItems): this is a deliberate
    couple action, unlike the lazy-expiry sweep which soft-marks `expired`
    for an audit trail."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, _, _ = _require_participant(request, engagement)
        if not is_couple_member:
            raise PermissionDenied("Only the couple can cancel.")
        if engagement.status not in (Engagement.STATUS_REQUESTED, Engagement.STATUS_OFFERED, Engagement.STATUS_HELD):
            return Response({"detail": "This can no longer be cancelled."}, status=400)

        engagement.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class EngagementListView(APIView):
    """GET /api/engagements/ — role-aware: a couple sees their own engagements,
    a vendor sees the ones they're matched to."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        _expire_stale_holds()
        agent = _my_agent(request)
        if agent:
            qs = Engagement.objects.filter(agent=agent)
        else:
            couple = get_active_couple(request.user)
            qs = Engagement.objects.filter(couple=couple) if couple else Engagement.objects.none()
        return Response(EngagementSerializer(qs, many=True).data)


def _to_booking_status(engagement_status):
    """Collapses Engagement's 7-value status vocabulary down to the
    4-value one the admin dashboard/reports UI renders — mirrors the
    frontend's old toEngagementStatus() so both admin pages agree."""
    if engagement_status == Engagement.STATUS_IN_PROGRESS:
        return "Confirmed"
    if engagement_status == Engagement.STATUS_COMPLETED:
        return "Completed"
    if engagement_status in (Engagement.STATUS_CANCELLED, Engagement.STATUS_EXPIRED):
        return "Cancelled"
    return "Pending"  # requested / offered / held


def _serialize_admin_booking(e):
    profile = getattr(e.couple, "couple_profile", None)
    customer_name = profile.display_name if profile else _full_name(e.couple.user_one)
    return {
        "id": e.id,
        "customer_name": customer_name,
        "customer_email": e.couple.user_one.email,
        "customer_phone": e.couple.user_one.phone or "",
        "vendor_name": e.agent.name,
        "vendor_category": e.agent.category,
        "package_name": e.package.name if e.package else "—",
        "location": profile.district if profile else "",
        "wedding_date": profile.wedding_date.isoformat() if profile and profile.wedding_date else None,
        "guest_count": profile.guest_count if profile else 0,
        "amount": float(e.total_amount),
        "status": _to_booking_status(e.status),
        "advance_paid": e.advance_paid,
        "balance_paid": e.balance_paid,
        "created_at": e.created_at.isoformat(),
        "updated_at": e.updated_at.isoformat(),
    }


class AdminRecentEngagementsView(APIView):
    """GET /api/engagements/admin/recent/ — staff-only feed of real
    marketplace bookings (advance/balance paid via PayAdvanceView /
    PayBalanceView) for the admin dashboard's Recent Booking Activity
    panel. Distinct from the legacy CustomerRequirement feed in the
    `wedding` app (see wedding.views.list_customers) — that one only ever
    reflects the pre-match wedding request form, so a couple paying their
    advance never showed up there."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role not in ("subadmin", "admin"):
            raise PermissionDenied("Staff only.")
        _expire_stale_holds()
        qs = Engagement.objects.select_related(
            "couple__user_one", "couple__user_two", "couple__couple_profile",
            "agent", "package",
        ).order_by("-updated_at")[:20]
        return Response([_serialize_admin_booking(e) for e in qs])


class AdminAllBookingsView(APIView):
    """GET /api/engagements/admin/bookings/ — staff-only, unbounded feed of
    every real marketplace booking (Engagement), for the Reports Center.
    Unlike AdminRecentEngagementsView (capped at 20, for the dashboard's
    "Recent Activity" widget), this returns the full history so the Reports
    Center's Bookings/Vendors/Customers/Revenue breakdowns reflect actual
    couples booking actual vendor packages — not the legacy pre-match
    CustomerRequirement feed, which never lines up with a real vendor,
    price, or payment."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role not in ("subadmin", "admin"):
            raise PermissionDenied("Staff only.")
        _expire_stale_holds()
        qs = Engagement.objects.select_related(
            "couple__user_one", "couple__user_two", "couple__couple_profile",
            "agent", "package",
        ).order_by("-created_at")
        return Response([_serialize_admin_booking(e) for e in qs])


class AdminSummaryView(APIView):
    """GET /api/engagements/admin/summary/ — staff-only aggregate stats for
    the Admin Command Center and Reports Center headline cards. Replaces the
    legacy wedding.views.dashboard (which only ever counted CustomerRequirement
    rows from the old pre-match wedding-request flow, and had no concept of
    real revenue) with numbers sourced from the actual data: bookings from
    Engagement, vendors from vendors.ServiceAgent, revenue from
    payments.Payment."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role not in ("subadmin", "admin"):
            raise PermissionDenied("Staff only.")

        from django.db.models import Sum

        from accounts.models import User
        from payments.models import Payment
        from vendors.models import ServiceAgent
        from wedding_services.models import WeddingServiceRequest

        _expire_stale_holds()

        pending = Engagement.objects.filter(
            status__in=[Engagement.STATUS_REQUESTED, Engagement.STATUS_OFFERED, Engagement.STATUS_HELD],
        ).count()
        confirmed = Engagement.objects.filter(status=Engagement.STATUS_IN_PROGRESS).count()
        completed = Engagement.objects.filter(status=Engagement.STATUS_COMPLETED).count()
        cancelled = Engagement.objects.filter(
            status__in=[Engagement.STATUS_CANCELLED, Engagement.STATUS_EXPIRED],
        ).count()
        total = Engagement.objects.count()

        # Vendor-booking payments split commission/payout — only the
        # commission side is platform revenue, the rest is owed to the
        # vendor. Payments with no engagement attached (photo/profile
        # unlock, subscriptions) have no vendor on the other end, so the
        # whole amount counts as platform revenue.
        booking_commission = Payment.objects.filter(
            status="completed", engagement__isnull=False,
        ).aggregate(total=Sum("commission_lkr"))["total"] or 0
        platform_only = Payment.objects.filter(
            status="completed", engagement__isnull=True,
        ).aggregate(total=Sum("amount_lkr"))["total"] or 0
        revenue = float(booking_commission) + float(platform_only)

        return Response({
            "total_bookings": total,
            "pending_bookings": pending,
            "confirmed_bookings": confirmed,
            "completed_bookings": completed,
            "cancelled_bookings": cancelled,
            "customer_requests": WeddingServiceRequest.objects.count(),
            "registered_vendors": ServiceAgent.objects.count(),
            "registered_users": User.objects.count(),
            "revenue_lkr": revenue,
        })


class AdminDailyTrendView(APIView):
    """GET /api/engagements/admin/daily-trend/?days=30 — staff-only,
    day-by-day revenue and new-booking counts for the Reports Center's
    trend charts. `days` defaults to 30 and is capped at 90.

    Revenue here uses the same definition as AdminSummaryView (commission
    on vendor bookings + the full amount of vendor-less payments like
    profile/photo unlock), bucketed by the day each Payment actually
    happened — not by "when a booking was last touched", which is what the
    old client-side month-bucketed chart used, so it never lined up with
    the real revenue figure shown on the KPI cards. Every day in range is
    included even with zero activity, so a quiet stretch reads as a flat
    line instead of a missing bar."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role not in ("subadmin", "admin"):
            raise PermissionDenied("Staff only.")

        from datetime import timedelta

        from django.db.models import Case, Count, DecimalField, F, Sum, When
        from django.db.models.functions import TruncDate

        from payments.models import Payment

        try:
            days = int(request.query_params.get("days", 30))
        except (TypeError, ValueError):
            days = 30
        days = max(1, min(days, 90))

        today = timezone.localdate()
        start = today - timedelta(days=days - 1)

        revenue_rows = (
            Payment.objects.filter(
                status="completed", created_at__date__gte=start, created_at__date__lte=today,
            )
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(
                revenue=Sum(
                    Case(
                        When(engagement__isnull=False, then=F("commission_lkr")),
                        default=F("amount_lkr"),
                        output_field=DecimalField(max_digits=12, decimal_places=2),
                    )
                )
            )
        )
        revenue_by_day = {row["day"]: float(row["revenue"] or 0) for row in revenue_rows}

        booking_rows = (
            Engagement.objects.filter(created_at__date__gte=start, created_at__date__lte=today)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(count=Count("id"))
        )
        bookings_by_day = {row["day"]: row["count"] for row in booking_rows}

        result = []
        for i in range(days):
            d = start + timedelta(days=i)
            result.append({
                "date": d.isoformat(),
                "label": d.strftime("%b %d"),
                "revenue": revenue_by_day.get(d, 0),
                "bookings": bookings_by_day.get(d, 0),
            })
        return Response(result)


class EngagementDetailView(APIView):
    """GET /api/engagements/<id>/"""
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        _expire_stale_holds()
        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, is_agent, is_staff = _require_participant(request, engagement)
        viewer_role = "couple" if is_couple_member else "vendor" if is_agent else "staff"
        return Response({**EngagementSerializer(engagement).data, "viewer_role": viewer_role})


class PayAdvanceView(APIView):
    """POST /api/engagements/<id>/pay-advance/ — simulated gateway
    confirmation, backed by a real (admin-held, not vendor-direct) Payment
    ledger row."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        from payments.models import Payment

        _expire_stale_holds()

        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, _, _ = _require_participant(request, engagement)
        if not is_couple_member:
            raise PermissionDenied("Only the couple can pay.")
        if engagement.status not in (Engagement.STATUS_OFFERED, Engagement.STATUS_HELD):
            return Response({"detail": "No open offer to pay for."}, status=400)
        if engagement.advance_paid:
            return Response({"detail": "Advance already paid."}, status=400)

        commission, payout = _split_commission(engagement.advance_amount, ADVANCE_COMMISSION_FRACTION)
        Payment.objects.create(
            user=request.user,
            engagement=engagement,
            purpose="advance",
            amount_lkr=engagement.advance_amount,
            status="completed",
            gateway_ref=request.data.get("transaction_id", ""),
            commission_lkr=commission,
            vendor_payout_lkr=payout,
            payout_status="held",
        )
        engagement.advance_paid = True
        engagement.hold_expires_at = None
        engagement.start()
        engagement.save()

        VendorNotification.objects.create(
            vendor=engagement.agent,
            title="Advance payment received",
            message=f"LKR {engagement.advance_amount} advance received for {engagement.category.label} — your payout (LKR {payout}) is held in escrow until released by the platform.",
        )
        return Response(EngagementSerializer(engagement).data)


class PayBalanceView(APIView):
    """POST /api/engagements/<id>/pay-balance/ — unlocks only once every
    Vendor Checklist item (Milestones + vendor-responsible task items) is
    done; the couple's own checklist doesn't gate this."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        from payments.models import Payment

        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, _, _ = _require_participant(request, engagement)
        if not is_couple_member:
            raise PermissionDenied("Only the couple can pay.")
        if not engagement.advance_paid:
            return Response({"detail": "Pay the advance first."}, status=400)
        if engagement.balance_paid:
            return Response({"detail": "Balance already paid."}, status=400)
        if engagement.milestones.exclude(status=Milestone.STATUS_DONE).exists():
            return Response({"detail": "All milestones must be completed before paying the balance."}, status=400)
        if engagement.checklist_items.filter(
            responsible=ChecklistItem.RESPONSIBLE_VENDOR, kind=ChecklistItem.KIND_TASK, is_done=False,
        ).exists():
            return Response({"detail": "The vendor still has open checklist items to complete first."}, status=400)

        commission, payout = _split_commission(engagement.balance_amount, BALANCE_COMMISSION_FRACTION)
        Payment.objects.create(
            user=request.user,
            engagement=engagement,
            purpose="balance",
            amount_lkr=engagement.balance_amount,
            status="completed",
            gateway_ref=request.data.get("transaction_id", ""),
            commission_lkr=commission,
            vendor_payout_lkr=payout,
            payout_status="held",
        )
        engagement.balance_paid = True
        engagement.status = Engagement.STATUS_COMPLETED
        engagement.save()

        VendorNotification.objects.create(
            vendor=engagement.agent,
            title="Balance payment received",
            message=f"LKR {engagement.balance_amount} balance received for {engagement.category.label} — your payout (LKR {payout}) is held in escrow until released by the platform.",
        )
        return Response(EngagementSerializer(engagement).data)


class ChecklistAddView(APIView):
    """POST /api/engagements/<id>/checklist/  { title, responsible }
    Vendor-only — the vendor runs the job and authors the whole checklist
    (their own tasks, and anything they need from the couple). The couple
    can only tick off what's assigned to them, never add items."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        engagement = get_object_or_404(Engagement, pk=pk)
        _, is_agent, is_staff = _require_participant(request, engagement)
        if not (is_agent or is_staff):
            raise PermissionDenied("Only the vendor can add checklist items.")

        title = (request.data.get("title") or "").strip()
        if not title:
            return Response({"detail": "Title is required."}, status=400)

        responsible = request.data.get("responsible")
        if responsible not in (ChecklistItem.RESPONSIBLE_COUPLE, ChecklistItem.RESPONSIBLE_VENDOR):
            return Response({"detail": "responsible must be 'couple' or 'vendor'."}, status=400)

        added_by = ChecklistItem.RESPONSIBLE_VENDOR if is_agent else "system"

        ChecklistItem.objects.create(
            engagement=engagement, title=title, responsible=responsible, added_by=added_by,
        )

        # Only when it's actually on the couple to do something — a vendor
        # adding a task for themselves isn't news to the couple.
        if responsible == ChecklistItem.RESPONSIBLE_COUPLE:
            _notify_couple(
                engagement,
                title=f"{engagement.agent.name} added a new to-do",
                body=title,
            )
        return Response(EngagementSerializer(engagement).data, status=status.HTTP_201_CREATED)


class ChecklistToggleView(APIView):
    """POST /api/engagements/<id>/checklist/<item_id>/toggle/
    Only the party responsible for a task item may tick/untick it. Payment
    items aren't manually toggleable — they follow the real payment flow."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, item_id):
        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, is_agent, is_staff = _require_participant(request, engagement)

        item = get_object_or_404(ChecklistItem, pk=item_id, engagement=engagement)
        if item.kind != ChecklistItem.KIND_TASK:
            return Response({"detail": "Use the payment flow to complete this item."}, status=400)
        if item.requires_details:
            return Response({"detail": "Submit your requirements to complete this item."}, status=400)

        owns_item = (
            (item.responsible == ChecklistItem.RESPONSIBLE_COUPLE and is_couple_member)
            or (item.responsible == ChecklistItem.RESPONSIBLE_VENDOR and is_agent)
        )
        if not (owns_item or is_staff):
            raise PermissionDenied("Only the party responsible for this item can update it.")

        item.is_done = not item.is_done
        item.done_at = timezone.now() if item.is_done else None
        item.save()
        return Response(EngagementSerializer(engagement).data)


class ChecklistSubmitDetailsView(APIView):
    """POST /api/engagements/<id>/checklist/<item_id>/submit-details/
    { guest_count, notes } — couple-only, and only for the system-generated
    "share your requirements" item (requires_details=True). Replaces a plain
    toggle for that one item: the vendor needs actual details (how many
    guests, anything else relevant to that service), not just a checkmark,
    so submitting the form is what marks it done. Resubmitting (the item is
    already done) overwrites the previous answer, so the couple can correct
    it later without needing an admin/vendor to intervene."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, item_id):
        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, _, is_staff = _require_participant(request, engagement)

        item = get_object_or_404(ChecklistItem, pk=item_id, engagement=engagement)
        if not item.requires_details:
            return Response({"detail": "This item doesn't take a requirements submission."}, status=400)
        if not (is_couple_member or is_staff):
            raise PermissionDenied("Only the couple can submit requirements.")

        guest_count = request.data.get("guest_count")
        try:
            guest_count = int(guest_count)
            if guest_count <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return Response({"detail": "guest_count must be a positive whole number."}, status=400)

        notes = (request.data.get("notes") or "").strip()

        item.guest_count = guest_count
        item.details_notes = notes
        item.is_done = True
        item.done_at = timezone.now()
        item.save(update_fields=["guest_count", "details_notes", "is_done", "done_at"])

        # The couple's guest count doubles as the vendor's headcount
        # confirmation for categories that track one as a milestone (e.g.
        # Catering's "Final headcount confirmed", Venue's "...& layout
        # confirmed") — no need to make the vendor re-confirm a number the
        # couple just gave. Matched by title rather than a fixed list since
        # milestone templates are authored per vendor-category (see
        # engagements/matching.py) and only some of them track headcount at
        # all; categories without one are simply unaffected.
        headcount_milestone = engagement.milestones.filter(
            status=Milestone.STATUS_PENDING, title__icontains="headcount",
        ).first()
        if headcount_milestone:
            headcount_milestone.status = Milestone.STATUS_DONE
            headcount_milestone.completed_at = timezone.now()
            headcount_milestone.save(update_fields=["status", "completed_at"])
            VendorNotification.objects.create(
                vendor=engagement.agent,
                title="Headcount confirmed by the couple",
                message=f"{engagement.category.label}: {guest_count} guests — '{headcount_milestone.title}' was marked done automatically.",
            )

        return Response(EngagementSerializer(engagement).data)


class ChecklistDeleteView(APIView):
    """DELETE /api/engagements/<id>/checklist/<item_id>/
    Only whoever added a (non-system) task item can remove it again —
    system defaults (pay advance/balance, share requirements) aren't
    deletable, and you can't delete an item the *other* side added."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk, item_id):
        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, is_agent, is_staff = _require_participant(request, engagement)

        item = get_object_or_404(ChecklistItem, pk=item_id, engagement=engagement)
        if item.added_by == "system" and not is_staff:
            return Response({"detail": "This checklist item can't be deleted."}, status=400)

        added_it = (
            (item.added_by == ChecklistItem.RESPONSIBLE_COUPLE and is_couple_member)
            or (item.added_by == ChecklistItem.RESPONSIBLE_VENDOR and is_agent)
        )
        if not (added_it or is_staff):
            raise PermissionDenied("Only whoever added this item can delete it.")

        item.delete()
        return Response(EngagementSerializer(engagement).data)


class ChecklistCommentView(APIView):
    """POST /api/engagements/<id>/checklist/<item_id>/comment/  { comment }
    Vendor-only note on a task — the closest thing to communication on a
    checklist item, since there's no chat between the two sides."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, item_id):
        engagement = get_object_or_404(Engagement, pk=pk)
        _, is_agent, is_staff = _require_participant(request, engagement)
        if not (is_agent or is_staff):
            raise PermissionDenied("Only the vendor can comment on checklist items.")

        item = get_object_or_404(ChecklistItem, pk=item_id, engagement=engagement)
        if item.kind != ChecklistItem.KIND_TASK:
            return Response({"detail": "Only task items can have a comment."}, status=400)

        item.comment = (request.data.get("comment") or "").strip()
        item.save(update_fields=["comment"])
        return Response(EngagementSerializer(engagement).data)


class MilestoneCompleteView(APIView):
    """POST /api/engagements/<id>/milestones/<milestone_id>/complete/ — vendor-only."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, milestone_id):
        engagement = get_object_or_404(Engagement, pk=pk)
        _, is_agent, is_staff = _require_participant(request, engagement)
        if not (is_agent or is_staff):
            raise PermissionDenied("Only the matched vendor can update milestones.")

        milestone = get_object_or_404(Milestone, pk=milestone_id, engagement=engagement)
        milestone.status = Milestone.STATUS_DONE
        milestone.completed_at = timezone.now()
        milestone.save()

        _notify_couple(
            engagement,
            title=f"{engagement.agent.name} completed a milestone",
            body=f"{milestone.title} — {engagement.category.label}",
        )
        return Response(EngagementSerializer(engagement).data)


class RequestCreateView(APIView):
    """POST /api/engagements/<id>/requests/  { message }
    Couple-only. Not a checklist item (only the vendor authors those) and
    not a chat (there isn't one) — a one-way note that lands in the
    vendor's dashboard for them to act on or dismiss."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, _, _ = _require_participant(request, engagement)
        if not is_couple_member:
            raise PermissionDenied("Only the couple can send a request.")

        message = (request.data.get("message") or "").strip()
        if not message:
            return Response({"detail": "Message is required."}, status=400)

        ChecklistRequest.objects.create(engagement=engagement, message=message)
        VendorNotification.objects.create(
            vendor=engagement.agent,
            title="New request from your couple",
            message=message[:200],
        )
        return Response(EngagementSerializer(engagement).data, status=status.HTTP_201_CREATED)


class RequestAddToChecklistView(APIView):
    """POST /api/engagements/<id>/requests/<request_id>/add-to-checklist/
    Vendor-only. Turns a couple's request into a real checklist task on the
    vendor's own checklist — the vendor is still the one authoring it, this
    just pre-fills the title from what was asked."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, request_id):
        engagement = get_object_or_404(Engagement, pk=pk)
        _, is_agent, is_staff = _require_participant(request, engagement)
        if not (is_agent or is_staff):
            raise PermissionDenied("Only the vendor can act on a request.")

        req = get_object_or_404(ChecklistRequest, pk=request_id, engagement=engagement)
        if req.status != ChecklistRequest.STATUS_PENDING:
            return Response({"detail": "This request has already been handled."}, status=400)

        with transaction.atomic():
            item = ChecklistItem.objects.create(
                engagement=engagement, title=req.message,
                responsible=ChecklistItem.RESPONSIBLE_VENDOR, added_by=ChecklistItem.RESPONSIBLE_VENDOR,
            )
            req.status = ChecklistRequest.STATUS_ACTIONED
            req.resulting_item = item
            req.save(update_fields=["status", "resulting_item"])

        return Response(EngagementSerializer(engagement).data)


class RequestDismissView(APIView):
    """POST /api/engagements/<id>/requests/<request_id>/dismiss/ — vendor-only."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk, request_id):
        engagement = get_object_or_404(Engagement, pk=pk)
        _, is_agent, is_staff = _require_participant(request, engagement)
        if not (is_agent or is_staff):
            raise PermissionDenied("Only the vendor can act on a request.")

        req = get_object_or_404(ChecklistRequest, pk=request_id, engagement=engagement)
        if req.status != ChecklistRequest.STATUS_PENDING:
            return Response({"detail": "This request has already been handled."}, status=400)

        req.status = ChecklistRequest.STATUS_DISMISSED
        req.save(update_fields=["status"])
        return Response(EngagementSerializer(engagement).data)


class EngagementReviewView(APIView):
    """POST /api/engagements/<id>/review/  { rating, comment }
    Couple-only, and only once the engagement is completed — closes the
    loop with a real rating tied to a real finished transaction, not a
    free-text claim (see vendors.Review's `engagement`/`reviewer` fields)."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        from vendors.models import Review

        engagement = get_object_or_404(Engagement, pk=pk)
        is_couple_member, _, _ = _require_participant(request, engagement)
        if not is_couple_member:
            raise PermissionDenied("Only the couple can leave a review.")
        if engagement.status != Engagement.STATUS_COMPLETED:
            return Response({"detail": "You can only review a completed engagement."}, status=400)
        if Review.objects.filter(engagement=engagement).exists():
            return Response({"detail": "You've already reviewed this engagement."}, status=400)

        try:
            rating = int(request.data.get("rating"))
            if rating not in (1, 2, 3, 4, 5):
                raise ValueError
        except (TypeError, ValueError):
            return Response({"detail": "rating must be an integer from 1 to 5."}, status=400)

        couple = engagement.couple
        reviewer_name = couple.user_one.get_full_name() or couple.user_one.email

        Review.objects.create(
            agent=engagement.agent,
            engagement=engagement,
            package=engagement.package,
            reviewer=request.user,
            customer_name=reviewer_name,
            rating=rating,
            comment=(request.data.get("comment") or "").strip(),
        )
        return Response(EngagementSerializer(engagement).data, status=status.HTTP_201_CREATED)
