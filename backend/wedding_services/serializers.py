from django.contrib.auth import get_user_model
from rest_framework import serializers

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

User = get_user_model()


class CategoryPreferenceFieldSerializer(serializers.ModelSerializer):
    """Nested, read-only shape embedded in ServiceCategorySerializer."""
    class Meta:
        model = CategoryPreferenceField
        fields = ["id", "key", "label", "options", "order"]


class CategoryPreferenceFieldAdminSerializer(serializers.ModelSerializer):
    """Standalone CRUD shape for the booking-admin preference-field panel."""
    class Meta:
        model = CategoryPreferenceField
        fields = ["id", "category", "key", "label", "options", "order"]


class ServiceCategorySerializer(serializers.ModelSerializer):
    # Named after the model's related_name, not "fields" — that name is
    # reserved by DRF's Serializer.fields property and would break here.
    preference_fields = CategoryPreferenceFieldSerializer(many=True, read_only=True)

    class Meta:
        model = ServiceCategory
        fields = ["id", "key", "label", "icon", "description", "order", "preference_fields"]


class ServiceCategoryAdminSerializer(serializers.ModelSerializer):
    """Standalone CRUD shape for the booking-admin categories panel — lets
    admin add/edit/delete a whole card, not just its preference fields."""
    class Meta:
        model = ServiceCategory
        fields = ["id", "key", "label", "icon", "description", "order", "is_active"]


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


class WeddingEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = WeddingEvent
        fields = [
            "id", "title", "description", "event_date", "event_type",
            "is_completed", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class BlockedProfileSerializer(serializers.ModelSerializer):
    blocked_user_name = serializers.SerializerMethodField()

    class Meta:
        model = BlockedProfile
        fields = ["id", "blocked_user", "blocked_user_name", "reason", "created_at"]
        read_only_fields = ["id", "created_at"]

    def get_blocked_user_name(self, obj):
        return getattr(obj.blocked_user, "get_full_name", lambda: "")() or obj.blocked_user.username


class TestimonialSerializer(serializers.ModelSerializer):
    """Couple-facing: their own submitted testimonials, including status
    so they can see it's still pending review."""
    couple_names = serializers.SerializerMethodField()

    class Meta:
        model = Testimonial
        fields = ["id", "rating", "review_text", "status", "couple_names", "created_at"]
        read_only_fields = ["id", "status", "couple_names", "created_at"]

    def get_couple_names(self, obj):
        profile = getattr(obj.couple, "couple_profile", None)
        if profile and profile.display_name:
            return profile.display_name
        return None

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value


class TestimonialQueueSerializer(serializers.ModelSerializer):
    """Subadmin-facing: who submitted it and the couple it's tied to, so
    a reviewer has enough context to approve/reject responsibly."""
    submitted_by_name = serializers.SerializerMethodField()
    submitted_by_email = serializers.EmailField(source="submitted_by.email", read_only=True)
    couple_names = serializers.SerializerMethodField()

    class Meta:
        model = Testimonial
        fields = [
            "id", "rating", "review_text", "status",
            "submitted_by_name", "submitted_by_email", "couple_names", "created_at",
        ]

    def get_submitted_by_name(self, obj):
        return getattr(obj.submitted_by, "get_full_name", lambda: "")() or obj.submitted_by.email

    def get_couple_names(self, obj):
        profile = getattr(obj.couple, "couple_profile", None)
        names = [n for n in (profile.bride_name, profile.groom_name)] if profile else []
        names = [n for n in names if n]
        return " & ".join(names) if names else None


class PublicTestimonialSerializer(serializers.ModelSerializer):
    """Homepage-facing: no couple/user FKs, just what's safe to show
    publicly — display name, district, and roughly when they married."""
    names = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    married = serializers.SerializerMethodField()

    class Meta:
        model = Testimonial
        fields = ["id", "rating", "review_text", "names", "location", "married"]

    def get_couple_profile(self, obj):
        return getattr(obj.couple, "couple_profile", None)

    def get_names(self, obj):
        # Deliberately NOT using CoupleProfile.display_name here — it falls
        # back to the user's email when bride/groom names aren't set, which
        # would leak an email address on the public homepage.
        profile = self.get_couple_profile(obj)
        names = [n for n in (profile.bride_name, profile.groom_name)] if profile else []
        names = [n for n in names if n]
        return " & ".join(names) if names else "A Vows & Venues couple"

    def get_location(self, obj):
        profile = self.get_couple_profile(obj)
        return profile.district if profile else ""

    def get_married(self, obj):
        profile = self.get_couple_profile(obj)
        if profile and profile.wedding_date:
            return profile.wedding_date.strftime("%B %Y")
        return ""
