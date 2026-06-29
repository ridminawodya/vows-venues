from rest_framework import serializers
from .models import UserProfile, Proposal, FamilyRequirement, Notification


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = "__all__"


class ProposalSerializer(serializers.ModelSerializer):
    """
    Read shape matches what FamilyPortal.tsx maps:
      p.sender_name, p.sender_age, p.sender_district,
      p.sender_province, p.sender_profession,
      p.compatibility_score, p.status, p.created_at, p.message
    """
    sender_name       = serializers.CharField(source="sender.name",       read_only=True)
    sender_age        = serializers.IntegerField(source="sender.age",      read_only=True)
    sender_district   = serializers.CharField(source="sender.district",    read_only=True)
    sender_province   = serializers.CharField(source="sender.province",    read_only=True)
    sender_profession = serializers.CharField(source="sender.profession",  read_only=True)

    class Meta:
        model = Proposal
        fields = [
            "id",
            "sender", "receiver",
            "sender_name", "sender_age",
            "sender_district", "sender_province", "sender_profession",
            "message",
            "status",
            "compatibility_score",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class FamilyRequirementSerializer(serializers.ModelSerializer):
    """
    Matches RequirementBuilder fields:
      ageMin, ageMax, religion, province, education, profession, notes
    Note: frontend sends camelCase, we accept both via source mapping.
    """
    ageMin    = serializers.CharField(source="age_min",   required=False, allow_blank=True)
    ageMax    = serializers.CharField(source="age_max",   required=False, allow_blank=True)

    class Meta:
        model = FamilyRequirement
        fields = [
            "id", "user",
            "ageMin", "ageMax",
            "religion", "province", "education", "profession", "notes",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class NotificationSerializer(serializers.ModelSerializer):
    """
    Matches NotificationItem interface:
      id, type, title, message, timestamp (from created_at), read
    """
    timestamp = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "type", "title", "message", "timestamp", "read"]
        read_only_fields = ["id", "timestamp"]
