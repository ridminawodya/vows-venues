from rest_framework import serializers
from profiles.models import Profile, HardConstraint, SoftPreference, Horoscope, MatchResult, UserAction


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