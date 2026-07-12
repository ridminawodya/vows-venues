# backend/matchmaking/serializers.py
from rest_framework import serializers
from .models import PersonalInfo, PartnerPreference

class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = PersonalInfo
        # Exclude internal tracking variables handled by the view logic
        exclude = ('user', 'completion_percentage')

class PartnerPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = PartnerPreference
        exclude = ('user',)