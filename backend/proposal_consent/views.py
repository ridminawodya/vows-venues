from rest_framework import viewsets, status
from rest_framework.decorators import api_view, action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404

from .models import UserProfile, Proposal, FamilyRequirement, Notification
from .serializers import (
    UserProfileSerializer,
    ProposalSerializer,
    FamilyRequirementSerializer,
    NotificationSerializer,
)


# ─── Root health-check ──────────────────────────────────────────────────────
# Used by TestBackend.tsx  →  GET /api/
@api_view(["GET"])
def api_root(request):
    return Response({"status": "Vows & Venues API running ✦"})


# ─── Proposals ──────────────────────────────────────────────────────────────

class ProposalViewSet(viewsets.ModelViewSet):
    queryset = Proposal.objects.select_related("sender", "receiver").all()
    serializer_class = ProposalSerializer

    # GET /api/proposals/received/?user_id=<id>
    # Used by FamilyPortal fetchProposals()
    @action(detail=False, methods=["get"], url_path="received")
    def received(self, request):
        user_id = request.query_params.get("user_id")
        qs = Proposal.objects.select_related("sender", "receiver")
        if user_id:
            qs = qs.filter(receiver_id=user_id)
        serializer = ProposalSerializer(qs, many=True)
        return Response(serializer.data)

    # PATCH /api/proposals/<id>/  →  { "status": "accepted" | "rejected" | "withdrawn" }
    # Used by handleAccept() and handleDecline() in FamilyPortal
    def partial_update(self, request, *args, **kwargs):
        proposal = self.get_object()
        new_status = request.data.get("status")
        allowed = ["pending", "accepted", "rejected", "withdrawn"]
        if new_status not in allowed:
            return Response(
                {"error": f"status must be one of {allowed}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        proposal.status = new_status
        proposal.save()
        return Response(ProposalSerializer(proposal).data)

    # POST /api/proposals/  →  send a new proposal
    # Used by SendProposalForm via onSend callback
    def create(self, request, *args, **kwargs):
        # Frontend sends { receiverName, message }
        # We look up the receiver by name (simple approach; swap for id lookup if preferred)
        receiver_name = request.data.get("receiverName", "")
        message = request.data.get("message", "")
        sender_id = request.data.get("senderId")   # pass from frontend session/context

        try:
            receiver = UserProfile.objects.get(name__iexact=receiver_name)
        except UserProfile.DoesNotExist:
            return Response(
                {"error": f"No profile found with name '{receiver_name}'"},
                status=status.HTTP_404_NOT_FOUND,
            )

        sender = get_object_or_404(UserProfile, pk=sender_id) if sender_id else None
        if not sender:
            return Response({"error": "senderId is required"}, status=400)

        proposal = Proposal.objects.create(
            sender=sender,
            receiver=receiver,
            message=message,
            status="pending",
        )
        return Response(ProposalSerializer(proposal).data, status=status.HTTP_201_CREATED)


# ─── Family Requirements ─────────────────────────────────────────────────────

class FamilyRequirementViewSet(viewsets.ModelViewSet):
    queryset = FamilyRequirement.objects.all()
    serializer_class = FamilyRequirementSerializer

    # POST /api/family/requirements/
    # Used by handleSaveRequirements() in FamilyPortal
    def create(self, request, *args, **kwargs):
        serializer = FamilyRequirementSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─── User Profiles ───────────────────────────────────────────────────────────

class UserProfileViewSet(viewsets.ModelViewSet):
    queryset = UserProfile.objects.all()
    serializer_class = UserProfileSerializer

    # GET /api/profiles/<id>/dashboard/
    # Returns data for UserDashboardBanner:
    #   userName, profileCompletion, proposalsReceived, newMatches, isVerified
    @action(detail=True, methods=["get"], url_path="dashboard")
    def dashboard(self, request, pk=None):
        profile = self.get_object()
        proposals_received = Proposal.objects.filter(receiver=profile).count()
        # "new matches" — proposals in pending state as a simple proxy
        new_matches = Proposal.objects.filter(receiver=profile, status="pending").count()
        return Response({
            "userName": profile.name,
            "profileCompletion": profile.profile_completion,
            "proposalsReceived": proposals_received,
            "newMatches": new_matches,
            "isVerified": profile.is_verified,
        })

    # PATCH /api/profiles/<id>/photo/
    # Used by UserDashboardBanner onProfilePictureUpdate
    @action(detail=True, methods=["patch"], url_path="photo")
    def upload_photo(self, request, pk=None):
        profile = self.get_object()
        photo = request.FILES.get("photo")
        if not photo:
            return Response({"error": "No photo file provided"}, status=400)
        profile.photo = photo
        profile.save()
        return Response({"status": "photo updated", "photo_url": request.build_absolute_uri(profile.photo.url)})


# ─── Notifications ──────────────────────────────────────────────────────────

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer

    # GET /api/notifications/?user_id=<id>
    # Returns list matching NotificationItem interface used by NotificationBell
    def list(self, request, *args, **kwargs):
        user_id = request.query_params.get("user_id")
        qs = Notification.objects.order_by("-created_at")
        if user_id:
            qs = qs.filter(user_id=user_id)
        serializer = NotificationSerializer(qs, many=True)
        return Response(serializer.data)

    # PATCH /api/notifications/<id>/mark-read/
    @action(detail=True, methods=["patch"], url_path="mark-read")
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.read = True
        notif.save()
        return Response(NotificationSerializer(notif).data)

    # PATCH /api/notifications/mark-all-read/?user_id=<id>
    # Used by markAllAsRead() in NotificationBell
    @action(detail=False, methods=["patch"], url_path="mark-all-read")
    def mark_all_read(self, request):
        user_id = request.query_params.get("user_id")
        qs = Notification.objects.filter(read=False)
        if user_id:
            qs = qs.filter(user_id=user_id)
        qs.update(read=True)
        return Response({"status": "all marked as read"})
