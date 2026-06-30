from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import Proposal, ProposalItem
from .serializers import (
    ProposalSerializer, ProposalCreateSerializer,
    ProposalStatusUpdateSerializer,
)
from vendors.models import VendorPackage
from accounts.models import CoupleProfile


class ProposalListView(generics.ListAPIView):
    """GET /api/proposals/?couple_id=WL-2024-0047"""
    serializer_class = ProposalSerializer

    def get_queryset(self):
        qs = Proposal.objects.prefetch_related(
            "items", "items__package", "items__package__vendor",
            "items__package__vendor__category",
        )
        couple_id = self.request.query_params.get("couple_id")
        if couple_id:
            qs = qs.filter(couple__couple_id=couple_id)
        return qs.order_by("-created_at")


class ProposalDetailView(generics.RetrieveAPIView):
    """GET /api/proposals/<pk>/"""
    queryset = Proposal.objects.prefetch_related(
        "items__package__vendor__category"
    )
    serializer_class = ProposalSerializer


class ProposalCreateView(APIView):
    """
    POST /api/proposals/create/
    Couple submits a custom proposal from vendor browser.
    Body: { couple_id, package_ids: [1,2,3], couple_notes }
    """
    def post(self, request):
        ser = ProposalCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        couple_id_code = request.data.get("couple_id")
        couple = get_object_or_404(CoupleProfile, couple_id=couple_id_code)

        proposal = Proposal.objects.create(
            couple=couple,
            source=Proposal.SOURCE_COUPLE,
            status=Proposal.STATUS_UNDER_REVIEW,
            couple_notes=ser.validated_data.get("couple_notes", ""),
        )

        packages = VendorPackage.objects.filter(pk__in=ser.validated_data["package_ids"])
        for pkg in packages:
            ProposalItem.objects.create(proposal=proposal, package=pkg, price_snapshot=pkg.price)

        proposal.compute_totals()
        proposal.save()

        return Response(ProposalSerializer(proposal).data, status=status.HTTP_201_CREATED)


class ProposalStatusUpdateView(APIView):
    """
    PATCH /api/proposals/<pk>/status/
    Admin accepts/rejects; couple accepts to trigger pencil booking.
    """
    def patch(self, request, pk):
        proposal = get_object_or_404(Proposal, pk=pk)
        ser = ProposalStatusUpdateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        new_status  = ser.validated_data["status"]
        admin_notes = ser.validated_data.get("admin_notes", "")

        # Business logic transitions
        if new_status == Proposal.STATUS_PENCIL_BOOKED:
            proposal.set_pencil_booked()
            # Mark vendor availability
            _block_vendor_dates(proposal)
        elif new_status == Proposal.STATUS_CONFIRMED:
            if proposal.status != Proposal.STATUS_PENCIL_BOOKED:
                return Response({"error": "Can only confirm from pencil_booked state."}, status=400)
            proposal.status = Proposal.STATUS_CONFIRMED
        else:
            proposal.status = new_status

        if admin_notes:
            proposal.admin_notes = admin_notes

        proposal.save()
        return Response(ProposalSerializer(proposal).data)


class ProposalAcceptSystemView(APIView):
    """
    POST /api/proposals/<pk>/accept/
    Couple accepts the system proposal → pencil_booked.
    """
    def post(self, request, pk):
        proposal = get_object_or_404(Proposal, pk=pk, source=Proposal.SOURCE_SYSTEM)
        if proposal.status not in (Proposal.STATUS_PENDING, Proposal.STATUS_ACCEPTED):
            return Response({"error": f"Cannot accept from status '{proposal.status}'."}, status=400)
        proposal.set_pencil_booked()
        _block_vendor_dates(proposal)
        proposal.save()
        return Response(ProposalSerializer(proposal).data)


class ProposalRejectView(APIView):
    """
    POST /api/proposals/<pk>/reject/
    Couple rejects the system proposal.
    """
    def post(self, request, pk):
        proposal = get_object_or_404(Proposal, pk=pk)
        if proposal.status in (Proposal.STATUS_CONFIRMED, Proposal.STATUS_CANCELLED):
            return Response({"error": "Cannot reject from current status."}, status=400)
        proposal.status = Proposal.STATUS_REJECTED
        proposal.save()
        return Response(ProposalSerializer(proposal).data)


# ── Helpers ──────────────────────────────────────────────────────────────────

def _block_vendor_dates(proposal: Proposal):
    """Mark each vendor as unavailable on the couple's wedding date."""
    from vendors.models import VendorAvailability
    wedding_date = proposal.couple.wedding_date
    if not wedding_date:
        return
    for item in proposal.items.select_related("package__vendor"):
        VendorAvailability.objects.update_or_create(
            vendor=item.package.vendor,
            date=wedding_date,
            defaults={"is_booked": True},
        )
