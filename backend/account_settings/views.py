from django.contrib.auth import get_user_model
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import AuditLog
from payments.models import Payment, Subscription
from payments.serializers import PaymentHistorySerializer

from .models import (
    AccountPreference,
    FAQItem,
    LegalDocument,
    MatchFilterPreference,
    SavedPaymentMethod,
    SupportTicket,
)
from .serializers import (
    AccountActionSerializer,
    AccountPreferenceSerializer,
    ChangePasswordSerializer,
    ContactInfoSerializer,
    FAQItemSerializer,
    LegalDocumentSerializer,
    MatchFilterPreferenceSerializer,
    SavedPaymentMethodSerializer,
    SupportTicketSerializer,
)

User = get_user_model()


# ──────────────────────────────────────────────────────────────────────────
# Account Management
# ──────────────────────────────────────────────────────────────────────────
class ContactInfoView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/settings/account/contact/ — email + phone on the User row."""
    serializer_class = ContactInfoSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class AccountDeactivateView(APIView):
    """POST /api/settings/account/deactivate/ — password-confirmed self-deactivation.
    Mirrors the is_active flip accounts.views.ban_user/user_action use for
    admin-side suspension, plus the same AuditLog trail."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = AccountActionSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        user.is_active = False
        user.save(update_fields=["is_active"])

        AuditLog.objects.create(
            actor=user,
            action="SELF_DEACTIVATE",
            target_id=user.id,
            old_value="active",
            new_value="deactivated",
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response({"detail": "Your account has been deactivated."})


class AccountDeleteView(APIView):
    """POST /api/settings/account/delete/ — password-confirmed permanent deletion."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = AccountActionSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        AuditLog.objects.create(
            actor=user,
            action="SELF_DELETE",
            target_id=user.id,
            old_value="active",
            new_value="deleted",
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        user.delete()
        return Response({"detail": "Your account has been permanently deleted."}, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    """POST /api/settings/account/change-password/"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])

        AuditLog.objects.create(
            actor=user,
            action="SELF_CHANGE_PASSWORD",
            target_id=user.id,
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response({"detail": "Your password has been changed."})


# ──────────────────────────────────────────────────────────────────────────
# Match Preferences ("Filter Settings")
# ──────────────────────────────────────────────────────────────────────────
class MatchFilterPreferenceView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/settings/match-preferences/"""
    serializer_class = MatchFilterPreferenceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        obj, _ = MatchFilterPreference.objects.get_or_create(user=self.request.user)
        return obj


# ──────────────────────────────────────────────────────────────────────────
# App Preferences (language / theme)
# ──────────────────────────────────────────────────────────────────────────
class AccountPreferenceView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/settings/preferences/"""
    serializer_class = AccountPreferenceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        obj, _ = AccountPreference.objects.get_or_create(user=self.request.user)
        return obj


# ──────────────────────────────────────────────────────────────────────────
# Subscriptions & Billing
# ──────────────────────────────────────────────────────────────────────────
class MembershipView(APIView):
    """GET /api/settings/membership/ — current plan, defaulting to Free."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        sub = (
            Subscription.objects.filter(user=request.user, status="active")
            .order_by("-end_date")
            .first()
        )
        if not sub:
            return Response({
                "plan": "Free",
                "status": "active",
                "start_date": None,
                "end_date": None,
                "is_paid": False,
            })
        return Response({
            "plan": sub.plan,
            "status": sub.status,
            "start_date": sub.start_date,
            "end_date": sub.end_date,
            "is_paid": True,
        })


class BillingHistoryView(generics.ListAPIView):
    """GET /api/settings/billing-history/ — this user's payment records."""
    serializer_class = PaymentHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user)


class SavedPaymentMethodViewSet(viewsets.ModelViewSet):
    """/api/settings/payment-methods/ — masked, display-only card records."""
    serializer_class = SavedPaymentMethodSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SavedPaymentMethod.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        card = serializer.save(user=self.request.user)
        if card.is_default:
            SavedPaymentMethod.objects.filter(user=self.request.user).exclude(pk=card.pk).update(is_default=False)

    def perform_update(self, serializer):
        card = serializer.save()
        if card.is_default:
            SavedPaymentMethod.objects.filter(user=self.request.user).exclude(pk=card.pk).update(is_default=False)


# ──────────────────────────────────────────────────────────────────────────
# Help, Support & Legal
# ──────────────────────────────────────────────────────────────────────────
class FAQListView(generics.ListAPIView):
    """GET /api/settings/faqs/ — public read-only Help Center content."""
    queryset = FAQItem.objects.filter(is_active=True)
    serializer_class = FAQItemSerializer
    permission_classes = [permissions.IsAuthenticated]


class SupportTicketViewSet(viewsets.ModelViewSet):
    """/api/settings/support-tickets/ — Contact Us submissions + history."""
    serializer_class = SupportTicketSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "head"]

    def get_queryset(self):
        return SupportTicket.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class LegalDocumentListView(generics.ListAPIView):
    """GET /api/settings/legal/ — Terms & Conditions / Privacy Policy."""
    queryset = LegalDocument.objects.all()
    serializer_class = LegalDocumentSerializer
    permission_classes = [permissions.IsAuthenticated]
