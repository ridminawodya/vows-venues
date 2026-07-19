from rest_framework import serializers
from profiles.models import Profile, HardConstraint, SoftPreference, Horoscope, MatchResult, UserAction, MatchInterest


class HardConstraintSerializer(serializers.ModelSerializer):
    class Meta:
        model = HardConstraint
        fields = ['id', 'field_name', 'operator', 'value', 'constraint_type', 'weight']


class SoftPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = SoftPreference
        fields = ['id', 'attribute', 'weight', 'target_value']


class HoroscopeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Horoscope
        fields = ['id', 'file', 'matching_enabled', 'status', 'uploaded_at']
        read_only_fields = ['status']


class ProfileSerializer(serializers.ModelSerializer):
    age = serializers.ReadOnlyField()
    hard_constraints = HardConstraintSerializer(many=True, read_only=True)
    soft_preferences = SoftPreferenceSerializer(many=True, read_only=True)

    class Meta:
        model = Profile
        fields = [
            'id', 'full_name', 'gender', 'date_of_birth', 'age', 'religion', 'caste',
            'district', 'height_cm', 'education_level', 'profession_category',
            'profession_title', 'lifestyle_tags', 'bio', 'profile_completion_pct',
            'is_verified', 'hard_constraints', 'soft_preferences',
        ]
        read_only_fields = ['profile_completion_pct', 'is_verified']


class ProfileCardSerializer(serializers.ModelSerializer):
    """Lightweight, anonymized — what the OTHER side sees in match results."""
    display_id = serializers.SerializerMethodField()
    age = serializers.ReadOnlyField()

    class Meta:
        model = Profile
        # 'id' is included for the frontend to log UserActions against
        # (View Details / Save / Skip) — never render it in the UI, only display_id.
        fields = ['id', 'display_id', 'age', 'religion', 'district']

    def get_display_id(self, obj):
        return f"SK{1000 + obj.id}"


class MatchResultSerializer(serializers.ModelSerializer):
    candidate = ProfileCardSerializer(source='profile_b', read_only=True)

    class Meta:
        model = MatchResult
        fields = [
            'candidate', 'hard_constraints_passed', 'hard_constraints_total',
            'soft_preference_score', 'horoscope_status', 'horoscope_score', 'overall_score',
        ]


class UserActionSerializer(serializers.ModelSerializer):
    """
    Logs every interaction (viewed / saved / skipped / reported) between
    two profiles. This is the dataset Step 1 toward ML is built on — without
    real logged interactions, there's nothing to eventually train on.
    """
    target_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = UserAction
        fields = ['id', 'target_id', 'action', 'created_at']
        read_only_fields = ['id', 'created_at']

    def create(self, validated_data):
        target_id = validated_data.pop('target_id')
        profile = self.context['request'].user.profile
        # get_or_create avoids duplicate rows if the same action fires twice
        # (e.g. double-click), since (profile, target, action) is unique together
        action, _ = UserAction.objects.get_or_create(
            profile=profile, target_id=target_id, action=validated_data['action'],
        )
        return action
    

class MatchInterestSerializer(serializers.ModelSerializer):
    initiator_name = serializers.CharField(source='initiator.full_name', read_only=True)
    target_name = serializers.CharField(source='target.full_name', read_only=True)
    mutual = serializers.ReadOnlyField()
    contact_unlocked = serializers.ReadOnlyField()
    direction = serializers.SerializerMethodField()
 
    def get_direction(self, obj):
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return None
        return 'sent' if obj.initiator_id == request.user.profile.id else 'received'
 
    class Meta:
        model = MatchInterest
        fields = [
            'id', 'initiator', 'initiator_name', 'target', 'target_name',
            'status', 'photo_unlocked', 'mutual', 'contact_unlocked',
            'created_at', 'responded_at',
            'direction'
        ]
        read_only_fields = ['status', 'photo_unlocked', 'created_at', 'responded_at']
 
 
class MatchCardSerializer(serializers.ModelSerializer):
    """
    Flat shape matching what useMatchInterface.tsx / MatchProfileCard.tsx
    already expect from GET /profiles/ — see fetchProfile() in
    useMatchInterface.tsx for the exact field list this mirrors.
 
    Phone/email are only populated once the CALLING user's MatchInterest
    toward this candidate has contact_unlocked=True — otherwise they come
    back null, same as the frontend's "locked" state expects.
    """
    age_range = serializers.SerializerMethodField()
    education_level = serializers.SerializerMethodField()
    height_range = serializers.SerializerMethodField()
    profession = serializers.CharField(source='profession_title')
    interests = serializers.ListField(source='lifestyle_tags')
    compatibility = serializers.SerializerMethodField()
    is_kyc_verified = serializers.BooleanField(source='is_verified')
    biography = serializers.CharField(source='bio')
    phone = serializers.SerializerMethodField()
    email = serializers.SerializerMethodField()
 
    class Meta:
        model = Profile
        fields = [
            'id', 'full_name', 'age', 'age_range', 'province', 'district',
            'education_level', 'religion', 'height_range', 'profession',
            'profession_category', 'interests', 'compatibility',
            'is_kyc_verified', 'biography', 'family_background',
            'expectations', 'phone', 'email',
        ]
 
    def get_age_range(self, obj):
        return f"{max(obj.age - 2, 18)} - {obj.age + 2}"
 
    def get_education_level(self, obj):
        return obj.education_level.label if obj.education_level else ""
 
    def get_height_range(self, obj):
        if not obj.height_cm:
            return ""
        return f"{obj.height_cm - 3}cm - {obj.height_cm + 3}cm"
 
    def get_compatibility(self, obj):
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return 0
        mr = MatchResult.objects.filter(profile_a=request.user.profile, profile_b=obj).first()
        return float(mr.overall_score) if mr else 0
 
    def _my_interest(self, obj):
        request = self.context.get('request')
        if not request or not hasattr(request.user, 'profile'):
            return None
        return MatchInterest.objects.filter(initiator=request.user.profile, target=obj).first()
 
    def get_phone(self, obj):
        interest = self._my_interest(obj)
        return obj.user.phone if (interest and interest.contact_unlocked) else None
 
    def get_email(self, obj):
        interest = self._my_interest(obj)
        return obj.user.email if (interest and interest.contact_unlocked) else None