from rest_framework import serializers
from .models import Proposal, ProposalItem
from vendors.serializers import VendorPackageSerializer


class ProposalItemSerializer(serializers.ModelSerializer):
    package_detail = VendorPackageSerializer(source="package", read_only=True)
    vendor_name    = serializers.CharField(source="package.vendor.name", read_only=True)
    category_name  = serializers.CharField(source="package.vendor.category.name", read_only=True)
    category_icon  = serializers.CharField(source="package.vendor.category.icon", read_only=True)

    class Meta:
        model  = ProposalItem
        fields = ["id", "package", "package_detail", "vendor_name", "category_name", "category_icon", "price_snapshot"]


class ProposalItemCreateSerializer(serializers.Serializer):
    """Used when couple submits a custom proposal."""
    package_id = serializers.IntegerField()


class ProposalSerializer(serializers.ModelSerializer):
    items            = ProposalItemSerializer(many=True, read_only=True)
    hours_remaining  = serializers.ReadOnlyField()
    is_expired       = serializers.ReadOnlyField()
    couple_id_code   = serializers.CharField(source="couple.couple_id", read_only=True)

    class Meta:
        model  = Proposal
        fields = [
            "id", "couple", "couple_id_code", "source", "status",
            "couple_notes", "admin_notes",
            "subtotal", "service_fee", "total", "advance_amount", "balance_amount",
            "pencil_booked_at", "pencil_expires_at", "hours_remaining", "is_expired",
            "items", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "subtotal", "service_fee", "total", "advance_amount", "balance_amount",
            "pencil_booked_at", "pencil_expires_at", "created_at", "updated_at",
        ]


class ProposalCreateSerializer(serializers.Serializer):
    """Couple submits a custom proposal with selected package IDs."""
    package_ids  = serializers.ListField(child=serializers.IntegerField(), min_length=1)
    couple_notes = serializers.CharField(required=False, allow_blank=True)


class ProposalStatusUpdateSerializer(serializers.Serializer):
    """Admin updates proposal status."""
    status      = serializers.ChoiceField(choices=Proposal.STATUS_CHOICES)
    admin_notes = serializers.CharField(required=False, allow_blank=True)
