from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from django.contrib.auth import get_user_model
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework import generics

from django.db.models import Q

from .models import (
    ServiceCategory,
    CategoryPreferenceField,
    Couple,
    WeddingServiceRequest,
    ServiceUnlock,
    ServicePreference,
    ChatRequest,
    FamilyMember,
    AvailabilityDate,
    BlockedProfile,
    Testimonial,
    WeddingEvent,
)
from .serializers import (
    ServiceCategorySerializer,
    ServiceCategoryAdminSerializer,
    CategoryPreferenceFieldAdminSerializer,
    CoupleSerializer,
    WeddingServiceRequestSerializer,
    ServiceUnlockSerializer,
    ChatRequestSerializer,
    FamilyMemberSerializer,
    AvailabilityDateSerializer,
    BlockedProfileSerializer,
    TestimonialSerializer,
    PublicTestimonialSerializer,
    WeddingEventSerializer,
)

User = get_user_model()


def get_active_couple(user):
    return (
        Couple.objects.filter(user_one=user, is_active=True).first()
        or Couple.objects.filter(user_two=user, is_active=True).first()
    )


# ──────────────────────────────────────────────────────────────────────────
# GET /api/wedding-services/categories/
# Read-only catalog. Never hardcode this list on the frontend — always fetch.
# ──────────────────────────────────────────────────────────────────────────
class ServiceCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ServiceCategory.objects.filter(is_active=True)
    serializer_class = ServiceCategorySerializer
    permission_classes = [permissions.IsAuthenticated]
    # Small, bounded, admin-managed catalog — never paginate it. With the
    # default PAGE_SIZE=10, the 11th+ category (by `order`) was silently
    # missing from every consumer of this endpoint (confirmed: "Wedding
    # Planner", "Reception Hall", "Poruwa" were cut off page 1).
    pagination_class = None


class IsStaffOrReadOnly(permissions.BasePermission):
    """Anyone authenticated can read; only subadmin/admin can write.
    Mirrors the identical permission class in vendors/views.py."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return bool(request.user and request.user.is_authenticated)
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("subadmin", "admin")
        )

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


# ──────────────────────────────────────────────────────────────────────────
# Admin CRUD for the category cards themselves (add/edit/delete a whole
# Wedding Services card, not just its preference fields) — separate from
# the public, read-only ServiceCategoryViewSet above so that endpoint's
# behavior for existing consumers never changes.
# GET/POST /api/wedding-services/categories-admin/
# GET/PUT/PATCH/DELETE /api/wedding-services/categories-admin/<pk>/
# ──────────────────────────────────────────────────────────────────────────
class ServiceCategoryAdminListCreateView(generics.ListCreateAPIView):
    # Includes inactive categories too — unlike the public viewset, admin
    # needs to see (and reactivate) hidden ones.
    queryset = ServiceCategory.objects.all()
    serializer_class = ServiceCategoryAdminSerializer
    permission_classes = [IsStaffOrReadOnly]
    pagination_class = None


class ServiceCategoryAdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = ServiceCategory.objects.all()
    serializer_class = ServiceCategoryAdminSerializer
    permission_classes = [IsStaffOrReadOnly]


# ──────────────────────────────────────────────────────────────────────────
# Admin-managed preference field/option definitions per category.
# GET /api/wedding-services/preference-fields/?category=<id>
# POST/PUT/PATCH/DELETE — subadmin/admin only.
# ──────────────────────────────────────────────────────────────────────────
class CategoryPreferenceFieldListCreateView(generics.ListCreateAPIView):
    serializer_class = CategoryPreferenceFieldAdminSerializer
    permission_classes = [IsStaffOrReadOnly]
    # Same reasoning as ServiceCategoryViewSet — a small, bounded,
    # admin-managed list; never paginate it.
    pagination_class = None

    def get_queryset(self):
        qs = CategoryPreferenceField.objects.all()
        category_id = self.request.query_params.get("category")
        if category_id:
            qs = qs.filter(category_id=category_id)
        return qs


class CategoryPreferenceFieldDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = CategoryPreferenceField.objects.all()
    serializer_class = CategoryPreferenceFieldAdminSerializer
    permission_classes = [IsStaffOrReadOnly]


# ──────────────────────────────────────────────────────────────────────────
# /api/wedding-services/requests/  (list = "my submissions", create = submit form)
# ──────────────────────────────────────────────────────────────────────────
class WeddingServiceRequestViewSet(viewsets.ModelViewSet):
    serializer_class = WeddingServiceRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "head"]

    def get_queryset(self):
        return WeddingServiceRequest.objects.filter(submitted_by=self.request.user)

    def perform_create(self, serializer):
        couple = get_active_couple(self.request.user)
        wedding_request = serializer.save(submitted_by=self.request.user, couple=couple)

        # If the couple already exists, make sure a ServiceUnlock row exists
        # and record that the submitter has consented (submitting the form
        # counts as that partner's consent; the other partner still needs
        # to consent separately before services unlock).
        if couple:
            unlock, _ = ServiceUnlock.objects.get_or_create(couple=couple)
            unlock.wedding_request = wedding_request
            if couple.user_one_id == self.request.user.id:
                unlock.user_one_consent = True
            else:
                unlock.user_two_consent = True
            if unlock.is_unlocked and not unlock.unlocked_at:
                unlock.unlocked_at = timezone.now()
            unlock.save()


def get_requirement_conflict(couple, request_user):
    """Compares the two partners' most recent WeddingServiceRequest submissions.
    Returns None until both have submitted at least once; otherwise a dict
    describing which fields disagree, plus both sides' values so the frontend
    can render a side-by-side comparison (mirrors the per-category "you" vs
    "partner" comparison ServicePreferenceListView already returns)."""
    my_request = (
        WeddingServiceRequest.objects.filter(couple=couple, submitted_by=request_user)
        .order_by("-created_at").first()
    )
    partner_request = (
        WeddingServiceRequest.objects.filter(couple=couple)
        .exclude(submitted_by=request_user)
        .order_by("-created_at").first()
    )
    if not my_request or not partner_request:
        return None

    conflict = {
        "wedding_date": my_request.wedding_date != partner_request.wedding_date,
        "budget": my_request.budget != partner_request.budget,
    }
    if not conflict["wedding_date"] and not conflict["budget"]:
        return None

    return {
        "conflict": conflict,
        "my_wedding_date": my_request.wedding_date,
        "partner_wedding_date": partner_request.wedding_date,
        "my_budget": my_request.budget,
        "partner_budget": partner_request.budget,
    }


# ──────────────────────────────────────────────────────────────────────────
# GET /api/wedding-services/unlock-status/
# POST /api/wedding-services/unlock-status/consent/
# ──────────────────────────────────────────────────────────────────────────
class ServiceUnlockStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        couple = get_active_couple(request.user)
        if not couple:
            return Response({
                "has_couple": False,
                "is_unlocked": False,
                "has_submitted_request": WeddingServiceRequest.objects.filter(submitted_by=request.user).exists(),
                "message": "You don't have a matched partner yet. Wedding Services unlock once you're matched "
                           "and both of you agree.",
            })

        unlock, _ = ServiceUnlock.objects.get_or_create(couple=couple)
        serializer = ServiceUnlockSerializer(unlock, context={"request": request})
        data = serializer.data
        data["has_couple"] = True
        data["partner_name"] = CoupleSerializer(couple, context={"request": request}).data["partner_name"]
        data["has_submitted_request"] = WeddingServiceRequest.objects.filter(submitted_by=request.user).exists()
        data["requirement_conflict"] = get_requirement_conflict(couple, request.user)
        return Response(data)


class ServiceUnlockConsentView(APIView):
    """Partner explicitly agrees to unlock Wedding Services (used when the
    other partner already submitted the requirement form)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        couple = get_active_couple(request.user)
        if not couple:
            return Response({"detail": "No matched partner found."}, status=status.HTTP_400_BAD_REQUEST)

        unlock, _ = ServiceUnlock.objects.get_or_create(couple=couple)
        if couple.user_one_id == request.user.id:
            unlock.user_one_consent = True
        else:
            unlock.user_two_consent = True
        if unlock.is_unlocked and not unlock.unlocked_at:
            unlock.unlocked_at = timezone.now()
        unlock.save()

        serializer = ServiceUnlockSerializer(unlock, context={"request": request})
        return Response(serializer.data)


# ──────────────────────────────────────────────────────────────────────────
# Per-service preference matching
# GET /api/wedding-services/service-preferences/
# PUT /api/wedding-services/service-preferences/<category_id>/
# ──────────────────────────────────────────────────────────────────────────
class ServicePreferenceListView(APIView):
    """Returns every saved preference for the current user's couple, keyed
    by category id, shaped as {"<category_id>": {"you": {...}, "partner": {...}}}
    so it maps directly onto the frontend's PrefMap."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        couple = get_active_couple(request.user)
        if not couple:
            return Response({})

        prefs = ServicePreference.objects.filter(couple=couple).select_related("category")
        result = {}
        for pref in prefs:
            entry = result.setdefault(str(pref.category_id), {})
            role = "you" if pref.user_id == request.user.id else "partner"
            entry[role] = pref.choices
        return Response(result)


class ServicePreferenceDetailView(APIView):
    """Upserts the current user's choices for one category."""
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, category_id):
        couple = get_active_couple(request.user)
        if not couple:
            return Response({"detail": "No matched partner found."}, status=status.HTTP_400_BAD_REQUEST)

        category = get_object_or_404(ServiceCategory, pk=category_id, is_active=True)

        choices = request.data.get("choices", {})
        if not isinstance(choices, dict):
            return Response({"detail": "choices must be an object."}, status=status.HTTP_400_BAD_REQUEST)

        pref, _ = ServicePreference.objects.update_or_create(
            couple=couple, category=category, user=request.user,
            defaults={"choices": choices},
        )
        partner_pref = ServicePreference.objects.filter(
            couple=couple, category=category
        ).exclude(user=request.user).first()

        return Response({
            "category_id": category.id,
            "you": pref.choices,
            "partner": partner_pref.choices if partner_pref else None,
        })


# ──────────────────────────────────────────────────────────────────────────
# Chat requests
# ──────────────────────────────────────────────────────────────────────────
class ChatRequestViewSet(viewsets.ModelViewSet):
    serializer_class = ChatRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "head"]

    def get_queryset(self):
        user = self.request.user
        from django.db.models import Q
        return ChatRequest.objects.filter(Q(from_user=user) | Q(to_user=user))

    def perform_create(self, serializer):
        couple = get_active_couple(self.request.user)
        if not couple:
            raise permissions.exceptions.PermissionDenied("You need a matched partner to start a chat request.")
        to_user = couple.other_user(self.request.user)
        serializer.save(from_user=self.request.user, to_user=to_user)

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        from profiles.views import _ensure_conversation

        chat_request = self.get_object()
        if chat_request.to_user_id != request.user.id:
            return Response({"detail": "Not allowed."}, status=status.HTTP_403_FORBIDDEN)
        chat_request.status = "accepted"
        chat_request.responded_at = timezone.now()
        chat_request.conversation_id = _ensure_conversation(chat_request.from_user, chat_request.to_user)
        chat_request.save()
        return Response(ChatRequestSerializer(chat_request).data)

    @action(detail=True, methods=["post"])
    def decline(self, request, pk=None):
        chat_request = self.get_object()
        if chat_request.to_user_id != request.user.id:
            return Response({"detail": "Not allowed."}, status=status.HTTP_403_FORBIDDEN)
        chat_request.status = "declined"
        chat_request.responded_at = timezone.now()
        chat_request.save()
        return Response(ChatRequestSerializer(chat_request).data)


# ──────────────────────────────────────────────────────────────────────────
# Family members
# ──────────────────────────────────────────────────────────────────────────
class FamilyMemberViewSet(viewsets.ModelViewSet):
    serializer_class = FamilyMemberSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return FamilyMember.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        # If the invited email already belongs to a real account, link it
        # immediately so they can log in and view this dashboard right
        # away. Otherwise it stays unlinked until FamilyDashboardView
        # lazily links it the first time that email registers and logs in.
        linked_user = User.objects.filter(email__iexact=serializer.validated_data["email"]).first()
        serializer.save(owner=self.request.user, user=linked_user)


class FamilyDashboardView(APIView):
    """
    GET /api/wedding-services/family-dashboard/
    Read-only summary for a family member's account: which couple they're
    linked to, and that couple's wedding-planning progress. No write
    actions are exposed here — a family-role account has no other
    endpoint that lets it modify the owner's data.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        member = FamilyMember.objects.filter(user=request.user).select_related("owner").first()
        if not member:
            # Lazily claim any invite sent to this email before the
            # invited person had (or had linked) an account.
            member = FamilyMember.objects.filter(
                email__iexact=request.user.email, user__isnull=True
            ).select_related("owner").first()
            if member:
                member.user = request.user
                member.save(update_fields=["user"])

        if not member:
            return Response({"linked": False})

        owner = member.owner
        from wedding.models import CoupleProfile
        from profiles.models import Profile as MatchProfile
        from django.db.models import Q as DjangoQ

        couple_profile = CoupleProfile.objects.filter(
            DjangoQ(user=owner) | DjangoQ(partner_user=owner)
        ).first()
        partner_name = None
        couple_status = None
        wedding_date = None
        if couple_profile:
            couple_status = couple_profile.status
            other_user = (
                couple_profile.partner_user if couple_profile.user_id == owner.id
                else couple_profile.user
            )
            if other_user:
                other_profile = MatchProfile.objects.filter(user=other_user).first()
                partner_name = other_profile.full_name if other_profile else other_user.email

        unlock = None
        couple = get_active_couple(owner)
        if couple:
            unlock = ServiceUnlock.objects.filter(couple=couple).first()

        return Response({
            "linked": True,
            "relation": member.relation,
            "owner_name": owner.get_full_name() or owner.email,
            "couple_status": couple_status,
            "partner_name": partner_name,
            "wedding_date": wedding_date,
            "wedding_services_unlocked": bool(unlock and unlock.is_unlocked),
        })


# ──────────────────────────────────────────────────────────────────────────
# Availability dates
# GET /api/wedding-services/availability-dates/ — dates I've marked available
# PUT  /api/wedding-services/availability-dates/ — replace the full set
# ──────────────────────────────────────────────────────────────────────────
class AvailabilityDatesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        dates = AvailabilityDate.objects.filter(owner=request.user)
        return Response(AvailabilityDateSerializer(dates, many=True).data)

    def put(self, request):
        raw_dates = request.data.get("dates", [])
        if not isinstance(raw_dates, list):
            return Response({"detail": "dates must be a list."}, status=status.HTTP_400_BAD_REQUEST)

        parsed_dates = set()
        for value in raw_dates:
            parsed = parse_date(value) if isinstance(value, str) else None
            if not parsed:
                return Response({"detail": f"Invalid date: {value!r}"}, status=status.HTTP_400_BAD_REQUEST)
            parsed_dates.add(parsed)

        existing_dates = set(
            AvailabilityDate.objects.filter(owner=request.user).values_list("date", flat=True)
        )
        AvailabilityDate.objects.filter(
            owner=request.user, date__in=(existing_dates - parsed_dates)
        ).delete()
        AvailabilityDate.objects.bulk_create([
            AvailabilityDate(owner=request.user, date=d) for d in (parsed_dates - existing_dates)
        ])

        dates = AvailabilityDate.objects.filter(owner=request.user)
        return Response(AvailabilityDateSerializer(dates, many=True).data)


class AvailabilityDateDetailView(APIView):
    """DELETE /api/wedding-services/availability-dates/<date>/ — remove a
    single date immediately (the ✕ button), without needing another PUT."""
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, date):
        parsed = parse_date(date)
        if not parsed:
            return Response({"detail": "Invalid date."}, status=status.HTTP_400_BAD_REQUEST)
        AvailabilityDate.objects.filter(owner=request.user, date=parsed).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ──────────────────────────────────────────────────────────────────────────
# Wedding calendar — GET/POST /api/wedding-services/wedding-events/,
# GET/PATCH/DELETE /api/wedding-services/wedding-events/<id>/
# ──────────────────────────────────────────────────────────────────────────
class WeddingEventViewSet(viewsets.ModelViewSet):
    serializer_class = WeddingEventSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete", "head"]
    # The calendar page renders every event on the month grid at once — a
    # couple can easily rack up more than the default PAGE_SIZE=10 over the
    # course of planning, and paginating would silently drop events off the
    # calendar past page 1 (same trap ServiceCategoryViewSet documents).
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        couple = get_active_couple(user)
        # Owner-scoped so a solo (not-yet-matched) seeker's events still
        # show for them; also couple-scoped once matched so both partners
        # see the same calendar regardless of who created each event.
        q = Q(owner=user)
        if couple:
            q |= Q(couple=couple)
        return WeddingEvent.objects.filter(q).distinct()

    def perform_create(self, serializer):
        user = self.request.user
        couple = get_active_couple(user)

        # The requirement form resubmits the wedding date whenever it's
        # filled in (including every time during date-conflict resolution)
        # — upsert the single "wedding" event instead of creating a
        # duplicate "Wedding Day" entry on every submission.
        if serializer.validated_data.get("event_type") == "wedding":
            scope = Q(owner=user)
            if couple:
                scope |= Q(couple=couple)
            existing = WeddingEvent.objects.filter(scope, event_type="wedding").first()
            if existing:
                for field, value in serializer.validated_data.items():
                    setattr(existing, field, value)
                existing.owner = user
                if couple:
                    existing.couple = couple
                existing.save()
                serializer.instance = existing
                return

        serializer.save(owner=user, couple=couple)


# ──────────────────────────────────────────────────────────────────────────
# Blocked profiles
# ──────────────────────────────────────────────────────────────────────────
class BlockedProfileViewSet(viewsets.ModelViewSet):
    serializer_class = BlockedProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return BlockedProfile.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


# ──────────────────────────────────────────────────────────────────────────
# Testimonials — a confirmed couple can submit one success-story review.
# Subadmin moderation lives in accounts.views (mirrors the KYC/report
# queues); the public homepage only ever sees approved ones.
# ──────────────────────────────────────────────────────────────────────────
class TestimonialViewSet(viewsets.ModelViewSet):
    """/api/wedding-services/testimonials/ — list (mine) + submit."""
    serializer_class = TestimonialSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "head"]

    def get_queryset(self):
        return Testimonial.objects.filter(submitted_by=self.request.user)

    def perform_create(self, serializer):
        couple = get_active_couple(self.request.user)
        if not couple:
            raise ValidationError("You need a confirmed partner before you can share a review.")
        serializer.save(couple=couple, submitted_by=self.request.user)


class PublicTestimonialListView(APIView):
    """GET /api/wedding-services/testimonials/public/ — approved reviews
    for the homepage. Anonymous, read-only, no auth required."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        testimonials = Testimonial.objects.filter(status="approved").select_related(
            "couple__couple_profile"
        )[:9]
        return Response(PublicTestimonialSerializer(testimonials, many=True).data)
