from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404
from django.db import models as django_models
from django.utils import timezone

from .models import Proposal, ProposalItem
from .serializers import (
    ProposalSerializer, ProposalCreateSerializer,
    ProposalStatusUpdateSerializer,
)
from vendors.models import ServicePackage, Availability
from wedding.models import CoupleProfile


def _owned_couple(request, couple_id_code):
    """Resolve a couple_id code to a CoupleProfile the requesting user is
    actually part of — never trust the query param/body alone."""
    couple = get_object_or_404(CoupleProfile, couple_id=couple_id_code)
    if request.user.id not in (couple.user_id, couple.partner_user_id):
        raise PermissionDenied("You are not part of this couple.")
    return couple


def _block_vendor_dates(proposal):
    """Marks each vendor's calendar unavailable on the couple's wedding
    date once a proposal is pencil-booked, so double-booking is caught."""
    wedding_date = proposal.couple.wedding_date
    if not wedding_date:
        return
    agent_ids = proposal.items.values_list("package__agent_id", flat=True).distinct()
    for agent_id in agent_ids:
        Availability.objects.get_or_create(
            agent_id=agent_id,
            date=wedding_date,
            defaults={"is_blocked": True, "booking_reason": f"Proposal #{proposal.pk}"},
        )


class ProposalListView(generics.ListAPIView):
    """GET /api/proposals/?couple_id=WL-2024-0047 — only the couple's own two accounts may view."""
    serializer_class = ProposalSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        couple_id = self.request.query_params.get("couple_id")
        if not couple_id:
            return Proposal.objects.none()
        couple = _owned_couple(self.request, couple_id)
        return Proposal.objects.filter(couple=couple).prefetch_related(
            "items", "items__package", "items__package__agent",
        ).order_by("-created_at")


class ProposalDetailView(generics.RetrieveAPIView):
    """GET /api/proposals/<pk>/"""
    queryset = Proposal.objects.prefetch_related("items__package__agent")
    serializer_class = ProposalSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        proposal = super().get_object()
        if self.request.user.id not in (proposal.couple.user_id, proposal.couple.partner_user_id):
            raise PermissionDenied("You are not part of this couple.")
        return proposal


class ProposalCreateView(APIView):
    """
    POST /api/proposals/create/
    Couple submits a custom proposal from vendor browser.
    Body: { couple_id, package_ids: [1,2,3], couple_notes }
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = ProposalCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        couple = _owned_couple(request, request.data.get("couple_id"))

        proposal = Proposal.objects.create(
            couple=couple,
            source=Proposal.SOURCE_COUPLE,
            status=Proposal.STATUS_UNDER_REVIEW,
            couple_notes=ser.validated_data.get("couple_notes", ""),
        )

        packages = ServicePackage.objects.filter(pk__in=ser.validated_data["package_ids"])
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
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        proposal = get_object_or_404(Proposal, pk=pk)
        is_couple_member = request.user.id in (proposal.couple.user_id, proposal.couple.partner_user_id)
        is_staff = request.user.role in ("subadmin", "admin")
        if not (is_couple_member or is_staff):
            raise PermissionDenied("You are not part of this couple.")

        ser = ProposalStatusUpdateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        new_status  = ser.validated_data["status"]
        admin_notes = ser.validated_data.get("admin_notes", "")

        if new_status == Proposal.STATUS_PENCIL_BOOKED:
            proposal.set_pencil_booked()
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
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        proposal = get_object_or_404(Proposal, pk=pk, source=Proposal.SOURCE_SYSTEM)
        if request.user.id not in (proposal.couple.user_id, proposal.couple.partner_user_id):
            raise PermissionDenied("You are not part of this couple.")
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
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        proposal = get_object_or_404(Proposal, pk=pk, source=Proposal.SOURCE_SYSTEM)
        if request.user.id not in (proposal.couple.user_id, proposal.couple.partner_user_id):
            raise PermissionDenied("You are not part of this couple.")
        if proposal.status not in (Proposal.STATUS_PENDING, Proposal.STATUS_ACCEPTED):
            return Response({"error": f"Cannot reject from status '{proposal.status}'."}, status=400)
        proposal.status = Proposal.STATUS_REJECTED
        proposal.save(update_fields=["status", "updated_at"])
        return Response(ProposalSerializer(proposal).data)
