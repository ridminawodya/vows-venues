from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import (
    ServiceCategory,
    Couple,
    WeddingServiceRequest,
    ServiceUnlock,
    ServicePreference,
    ChatRequest,
    FamilyMember,
    AvailabilityDate,
    BlockedProfile,
)

User = get_user_model()


class ServiceCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCategory
        fields = ["id", "key", "label", "icon", "description", "order"]


class WeddingServiceRequestSerializer(serializers.ModelSerializer):
    services = serializers.SlugRelatedField(
        slug_field="key", queryset=ServiceCategory.objects.filter(is_active=True), many=True
    )

    class Meta:
        model = WeddingServiceRequest
        fields = [
            "id", "full_name", "email", "phone", "wedding_date", "location",
            "guest_count", "budget", "wedding_style", "meal_type", "notes",
            "services", "status", "created_at",
        ]
        read_only_fields = ["id", "status", "created_at"]

    def validate_guest_count(self, value):
        if value <= 0:
            raise serializers.ValidationError("Guest count must be greater than 0.")
        return value

    def validate_budget(self, value):
        if value <= 0:
            raise serializers.ValidationError("Budget must be greater than 0.")
        return value


class CoupleSerializer(serializers.ModelSerializer):
    partner_id = serializers.SerializerMethodField()
    partner_name = serializers.SerializerMethodField()

    class Meta:
        model = Couple
        fields = ["id", "matched_at", "is_active", "partner_id", "partner_name"]

    def get_partner_id(self, obj):
        request_user = self.context["request"].user
        return obj.other_user(request_user).id

    def get_partner_name(self, obj):
        request_user = self.context["request"].user
        partner = obj.other_user(request_user)
        return getattr(partner, "get_full_name", lambda: "")() or partner.username


class ServiceUnlockSerializer(serializers.ModelSerializer):
    is_unlocked = serializers.ReadOnlyField()
    my_consent = serializers.SerializerMethodField()
    partner_consent = serializers.SerializerMethodField()

    class Meta:
        model = ServiceUnlock
        fields = ["id", "couple", "wedding_request", "is_unlocked", "my_consent", "partner_consent", "unlocked_at"]

    def get_my_consent(self, obj):
        user = self.context["request"].user
        return obj.user_one_consent if obj.couple.user_one_id == user.id else obj.user_two_consent

    def get_partner_consent(self, obj):
        user = self.context["request"].user
        return obj.user_two_consent if obj.couple.user_one_id == user.id else obj.user_one_consent


class ServicePreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServicePreference
        fields = ["id", "category", "choices", "updated_at"]
        read_only_fields = ["id", "updated_at"]


class ChatRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatRequest
        fields = ["id", "from_user", "to_user", "message", "status", "conversation", "created_at", "responded_at"]
        read_only_fields = ["id", "from_user", "status", "conversation", "created_at", "responded_at"]


class FamilyMemberSerializer(serializers.ModelSerializer):
    is_linked = serializers.SerializerMethodField()

    class Meta:
        model = FamilyMember
        fields = ["id", "name", "email", "relation", "is_linked", "created_at"]
        read_only_fields = ["id", "is_linked", "created_at"]

    def get_is_linked(self, obj):
        return obj.user_id is not None


class AvailabilityDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvailabilityDate
        fields = ["id", "date", "created_at"]
        read_only_fields = ["id", "created_at"]


class BlockedProfileSerializer(serializers.ModelSerializer):
    blocked_user_name = serializers.SerializerMethodField()

    class Meta:
        model = BlockedProfile
        fields = ["id", "blocked_user", "blocked_user_name", "reason", "created_at"]
        read_only_fields = ["id", "created_at"]

    def get_blocked_user_name(self, obj):
        return getattr(obj.blocked_user, "get_full_name", lambda: "")() or obj.blocked_user.username
