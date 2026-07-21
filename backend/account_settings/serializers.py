from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import (
    AccountPreference,
    FAQItem,
    LegalDocument,
    MatchFilterPreference,
    SavedPaymentMethod,
    SupportTicket,
)

User = get_user_model()


class ContactInfoSerializer(serializers.ModelSerializer):
    current_password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["email", "phone", "current_password"]

    def validate_email(self, value):
        qs = User.objects.filter(email__iexact=value).exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("That email is already in use.")
        return value

    def validate(self, attrs):
        # Changing the login email is treated as a sensitive change —
        # require the current password, same as accounts.views password flows.
        if "email" in attrs and attrs["email"] != self.instance.email:
            password = attrs.get("current_password")
            if not password or not self.instance.check_password(password):
                raise serializers.ValidationError({"current_password": "Current password is required to change your email."})
        return attrs

    def update(self, instance, validated_data):
        validated_data.pop("current_password", None)
        return super().update(instance, validated_data)


class AccountActionSerializer(serializers.Serializer):
    """Shared shape for deactivate/delete — both require a password confirmation."""
    password = serializers.CharField(write_only=True)

    def validate_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Incorrect password.")
        return value


class MatchFilterPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = MatchFilterPreference
        fields = ["min_age", "max_age", "preferred_district", "preferred_religion", "updated_at"]
        read_only_fields = ["updated_at"]

    def validate(self, attrs):
        min_age = attrs.get("min_age", getattr(self.instance, "min_age", 18))
        max_age = attrs.get("max_age", getattr(self.instance, "max_age", 45))
        if min_age > max_age:
            raise serializers.ValidationError("Minimum age can't be greater than maximum age.")
        return attrs


class AccountPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccountPreference
        fields = [
            "language", "theme", "email_notifications", "push_notifications",
            "profile_visibility", "updated_at",
        ]
        read_only_fields = ["updated_at"]


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate_new_password(self, value):
        validate_password(value, user=self.context["request"].user)
        return value


class SavedPaymentMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedPaymentMethod
        fields = ["id", "brand", "last4", "exp_month", "exp_year", "cardholder_name", "is_default", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_exp_month(self, value):
        if not 1 <= value <= 12:
            raise serializers.ValidationError("Expiry month must be between 1 and 12.")
        return value


class FAQItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQItem
        fields = ["id", "question", "answer", "order"]


class SupportTicketSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = ["id", "subject", "message", "status", "created_at"]
        read_only_fields = ["id", "status", "created_at"]


class LegalDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = LegalDocument
        fields = ["doc_type", "title", "content", "updated_at"]
