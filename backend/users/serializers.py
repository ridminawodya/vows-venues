from rest_framework import serializers
from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = '__all__'
import re
import secrets
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from .models import (
    User, UserProfile, FamilyDetails, ReligiousDetails,
    LifestyleDetails, PartnerPreferences, UserPhoto, Interaction,
)


# ──────────────────────────────────────────────────────────────
# AUTH SERIALIZERS
# ──────────────────────────────────────────────────────────────

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('email', 'username', 'password', 'confirm_password')

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value.lower()

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        try:
            validate_password(data['password'])
        except DjangoValidationError as e:
            raise serializers.ValidationError({'password': list(e.messages)})
        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        token = secrets.token_urlsafe(32)
        user = User.objects.create_user(
            email=validated_data['email'],
            username=validated_data.get('username', validated_data['email'].split('@')[0]),
            password=validated_data['password'],
            email_verification_token=token,
        )
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()


# ──────────────────────────────────────────────────────────────
# PROFILE SERIALIZERS
# ──────────────────────────────────────────────────────────────

class UserPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserPhoto
        fields = ('id', 'image', 'is_primary', 'order', 'uploaded_at')
        read_only_fields = ('id', 'uploaded_at')


class UserProfileSerializer(serializers.ModelSerializer):
    age = serializers.ReadOnlyField()
    completion_percent = serializers.ReadOnlyField()

    class Meta:
        model = UserProfile
        exclude = ('user',)


class FamilyDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = FamilyDetails
        exclude = ('user',)


class ReligiousDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReligiousDetails
        exclude = ('user',)


class LifestyleDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = LifestyleDetails
        exclude = ('user',)


class PartnerPreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = PartnerPreferences
        exclude = ('user',)


class FullUserSerializer(serializers.ModelSerializer):
    """Complete user object with all nested profile data."""
    profile = UserProfileSerializer(read_only=True)
    family_details = FamilyDetailsSerializer(read_only=True)
    religious_details = ReligiousDetailsSerializer(read_only=True)
    lifestyle_details = LifestyleDetailsSerializer(read_only=True)
    partner_preferences = PartnerPreferencesSerializer(read_only=True)
    photos = UserPhotoSerializer(many=True, read_only=True)

    class Meta:
        model = User
        fields = (
            'id', 'email', 'username', 'email_verified', 'is_admin_approved',
            'is_banned', 'is_staff', 'created_at',
            'profile', 'family_details', 'religious_details',
            'lifestyle_details', 'partner_preferences', 'photos',
        )
        read_only_fields = fields


class PublicProfileSerializer(serializers.ModelSerializer):
    """Public-facing profile (masks sensitive data)."""
    profile = UserProfileSerializer(read_only=True)
    religious_details = ReligiousDetailsSerializer(read_only=True)
    lifestyle_details = LifestyleDetailsSerializer(read_only=True)
    family_details = FamilyDetailsSerializer(read_only=True)
    photos = UserPhotoSerializer(many=True, read_only=True)

    class Meta:
        model = User
        fields = ('id', 'profile', 'religious_details', 'lifestyle_details', 'family_details', 'photos')


class AdminUserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ('id', 'email', 'username', 'email_verified', 'is_admin_approved', 'is_banned', 'created_at', 'profile')


class InteractionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interaction
        fields = ('id', 'receiver', 'interaction_type', 'created_at')
        read_only_fields = ('id', 'created_at')
