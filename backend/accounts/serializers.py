from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import CoupleProfile

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ["id", "username", "email", "first_name", "last_name", "phone", "role"]
        read_only_fields = ["id", "role"]


class CoupleProfileSerializer(serializers.ModelSerializer):
    groom_name    = serializers.SerializerMethodField()
    groom_email   = serializers.EmailField(source="groom.email", read_only=True)
    display_name  = serializers.ReadOnlyField()

    class Meta:
        model  = CoupleProfile
        fields = [
            "id", "couple_id", "groom_name", "groom_email", "bride_name", "bride_email",
            "wedding_date", "guest_count", "budget_min", "budget_max",
            "special_notes", "district", "verified", "display_name",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "couple_id", "verified", "created_at", "updated_at"]

    def get_groom_name(self, obj):
        return obj.groom.get_full_name() or obj.groom.username


class CoupleProfileUpdateSerializer(serializers.ModelSerializer):
    """Subset of fields the couple can self-edit."""
    class Meta:
        model  = CoupleProfile
        fields = [
            "bride_name", "bride_email", "wedding_date",
            "guest_count", "budget_min", "budget_max",
            "special_notes", "district",
        ]
