from rest_framework import serializers
from .models import SeekerProfile, HardConstraints, SoftConstraints, HoroscopeDetails, MatchResult

class HardConstraintsSerializer(serializers.ModelSerializer):
    class Meta:
        model = HardConstraints
        fields = ['min_age', 'max_age', 'religions', 'castes', 'locations', 'min_height', 'max_height']


class SoftConstraintsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SoftConstraints
        fields = [
            'preferred_religions', 'religion_weight',
            'preferred_castes', 'caste_weight',
            'preferred_locations', 'location_weight',
            'preferred_educations', 'education_weight',
            'preferred_professions', 'profession_weight',
            'preferred_min_height', 'preferred_max_height', 'height_weight'
        ]


class HoroscopeDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = HoroscopeDetails
        fields = ['rasi', 'nakshatra', 'lagnam', 'kuja_dosha', 'horoscope_chart_data', 'is_enabled']


class SeekerProfileSerializer(serializers.ModelSerializer):
    hard_constraints = HardConstraintsSerializer(required=False)
    soft_constraints = SoftConstraintsSerializer(required=False)
    horoscope_details = HoroscopeDetailsSerializer(required=False)
    age = serializers.ReadOnlyField()

    class Meta:
        model = SeekerProfile
        fields = [
            'id', 'seeker_code', 'gender', 'date_of_birth', 'age', 'height',
            'education', 'profession', 'location', 'religion', 'caste', 'bio',
            'is_active', 'hard_constraints', 'soft_constraints', 'horoscope_details',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['seeker_code', 'created_at', 'updated_at']

    def create(self, validated_data):
        hard_data = validated_data.pop('hard_constraints', {})
        soft_data = validated_data.pop('soft_constraints', {})
        horo_data = validated_data.pop('horoscope_details', {})

        seeker = SeekerProfile.objects.create(**validated_data)

        # Create nested models
        HardConstraints.objects.create(seeker=seeker, **hard_data)
        SoftConstraints.objects.create(seeker=seeker, **soft_data)
        HoroscopeDetails.objects.create(seeker=seeker, **horo_data)

        return seeker

    def update(self, instance, validated_data):
        hard_data = validated_data.pop('hard_constraints', None)
        soft_data = validated_data.pop('soft_constraints', None)
        horo_data = validated_data.pop('horoscope_details', None)

        # Update Seeker fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update nested models
        if hard_data is not None:
            hc, _ = HardConstraints.objects.get_or_create(seeker=instance)
            for attr, value in hard_data.items():
                setattr(hc, attr, value)
            hc.save()

        if soft_data is not None:
            sc, _ = SoftConstraints.objects.get_or_create(seeker=instance)
            for attr, value in soft_data.items():
                setattr(sc, attr, value)
            sc.save()

        if horo_data is not None:
            hd, _ = HoroscopeDetails.objects.get_or_create(seeker=instance)
            for attr, value in horo_data.items():
                setattr(hd, attr, value)
            hd.save()

        return instance


class MatchSuggestionSerializer(serializers.Serializer):
    id = serializers.UUIDField(source='profile.id')
    seeker_code = serializers.CharField(source='profile.seeker_code')
    gender = serializers.CharField(source='profile.gender')
    age = serializers.IntegerField(source='profile.age')
    height = serializers.IntegerField(source='profile.height')
    education = serializers.CharField(source='profile.education')
    profession = serializers.CharField(source='profile.profession')
    location = serializers.CharField(source='profile.location')
    religion = serializers.CharField(source='profile.religion')
    caste = serializers.CharField(source='profile.caste')
    bio = serializers.CharField(source='profile.bio')
    score = serializers.FloatField()
    soft_score = serializers.FloatField(required=False, allow_null=True)
    match_id = serializers.UUIDField()
    status = serializers.CharField()
    porondam = serializers.JSONField(required=False, allow_null=True)
    proposal_status = serializers.CharField(required=False, allow_null=True)
    hard_validation = serializers.JSONField(required=False, allow_null=True)
