from rest_framework import serializers
from .models import CustomerRequirement
from .models import CoupleProfile
from profiles.models import Profile          # NEW — needed to resolve partner_profile_id/partner_name


class CoupleProfileSerializer(serializers.ModelSerializer):
    display_name = serializers.ReadOnlyField()

    class Meta:
        model = CoupleProfile
        fields = [
            "id", "couple_id", "groom_name", "groom_email",
            "bride_name", "bride_email", "wedding_date", "guest_count",
            "budget_min", "budget_max", "special_notes", "district",
            "verified", "display_name", "created_at", "updated_at",
        ]


class CoupleProposalSerializer(serializers.ModelSerializer):
    # Fixed, absolute reference to who proposed — NOT "my partner". Kept
    # for cases that care who initiated regardless of viewer (e.g. audit).
    initiator_email = serializers.EmailField(source='user.email', read_only=True)

    # NEW — resolved relative to request.user, so these always mean
    # "the other person in this couple", regardless of am_i_initiator.
    # Lets the frontend show a personal-details reveal on confirmation
    # without guessing which mutual match it corresponds to.
    #
    # partner_email was previously a static source='partner_user.email'
    # field — always the invited side's email regardless of who's asking.
    # That meant whoever WAS partner_user saw their own email labeled
    # "partner_email" (e.g. the "My Partner" card showing your own
    # address back to you). Now a SerializerMethodField like the rest of
    # the partner_* fields, so it's correct for both sides of the couple.
    partner_email = serializers.SerializerMethodField()
    partner_profile_id = serializers.SerializerMethodField()
    partner_name = serializers.SerializerMethodField()
    # Only meaningful once confirmed — this is the real, non-anonymous
    # detail reveal for the "My Partner" dashboard tab.
    partner_phone = serializers.SerializerMethodField()
    partner_district = serializers.SerializerMethodField()
    partner_profession = serializers.SerializerMethodField()
    partner_bio = serializers.SerializerMethodField()
    # False for an invite sent to an email with no account yet — lets the
    # frontend show "waiting for them to sign up" instead of "waiting for
    # them to accept" until registration links partner_user.
    partner_registered = serializers.SerializerMethodField()

    class Meta:
        model = CoupleProfile
        fields = [
            'id', 'couple_id', 'status', 'initiator_email', 'partner_email',
            'groom_name', 'groom_email', 'bride_name', 'bride_email',
            'partner_profile_id', 'partner_name', 'partner_phone',
            'partner_district', 'partner_profession', 'partner_bio',
            'partner_registered', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'couple_id', 'status', 'created_at', 'updated_at']

    def get_partner_registered(self, obj):
        return bool(obj.partner_user_id)

    def _other_user(self, obj):
        """
        The User on the opposite side from whoever's making the request.
        Falls back to obj.partner_user if there's no authenticated request
        in context (e.g. serializing outside a view, or admin/shell use).
        """
        request = self.context.get('request')
        if not request or not getattr(request.user, 'is_authenticated', False):
            return obj.partner_user
        return obj.partner_user if obj.user_id == request.user.id else obj.user

    def _other_profile(self, obj):
        other = self._other_user(obj)
        return Profile.objects.filter(user=other).first() if other else None

    def get_partner_email(self, obj):
        other = self._other_user(obj)
        if other:
            return other.email
        # Invite sent to an email with no account yet — only meaningful
        # from the inviter's side (the invited side can't view this couple
        # at all until they register and get linked as partner_user).
        return obj.partner_email or None

    def get_partner_profile_id(self, obj):
        profile = self._other_profile(obj)
        return profile.id if profile else None

    def get_partner_name(self, obj):
        profile = self._other_profile(obj)
        if profile:
            return profile.full_name
        other = self._other_user(obj)
        if other:
            return other.email
        return obj.partner_email or None

    def get_partner_phone(self, obj):
        other = self._other_user(obj)
        return other.phone if other else None

    def get_partner_district(self, obj):
        profile = self._other_profile(obj)
        return profile.district if profile else None

    def get_partner_profession(self, obj):
        profile = self._other_profile(obj)
        return profile.profession_title if profile else None

    def get_partner_bio(self, obj):
        profile = self._other_profile(obj)
        return profile.bio if profile else None


class CustomerRequirementSerializer(serializers.ModelSerializer):

    class Meta:
        model = CustomerRequirement

        fields = [

            "full_name",
            "email",
            "phone",
            "wedding_date",
            "location",
            "guest_count",
            "budget",
            "wedding_style",
            "meal_type",
            "notes",

            "venue",
            "catering",
            "photography",
            "decoration",
            "music",
            "makeup",
            "transport",
            "cake",
            "dress",
            "jewellery",
            "planner",
            "hall",

        ]

    def to_internal_value(self, data):

        # Convert React camelCase to Django snake_case

        mapping = {

            "fullName": "full_name",
            "weddingDate": "wedding_date",
            "guestCount": "guest_count",
            "weddingStyle": "wedding_style",
            "mealType": "meal_type"

        }

        new_data = data.copy()

        for old, new in mapping.items():

            if old in new_data:

                new_data[new] = new_data.pop(old)

        return super().to_internal_value(new_data)