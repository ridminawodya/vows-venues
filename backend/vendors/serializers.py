import json
import re

from rest_framework import serializers
from .models import ServiceAgent, ServicePackage, Availability, PortfolioImage, Review, Notification, VendorCategory

PHONE_RE = re.compile(r'^[0-9+\-\s()]{7,20}$')


class VendorCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = VendorCategory
        fields = '__all__'


class ServiceAgentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceAgent
        fields = '__all__'
        # `user` links this business record to its owning login — never
        # writable by the client, or a vendor could hijack another
        # vendor's record by PATCHing this field to their own id.
        read_only_fields = ['user']

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Business name is required.")
        return value.strip()

    def validate_contact(self, value):
        if not PHONE_RE.match(value.strip()):
            raise serializers.ValidationError("Enter a valid phone number.")
        return value.strip()

    def validate_description(self, value):
        if not value.strip():
            raise serializers.ValidationError("Description is required.")
        return value

    def validate_account_number(self, value):
        if value and not re.match(r'^[0-9]{4,20}$', value.strip()):
            raise serializers.ValidationError("Account number should be 4-20 digits.")
        return value


class ServicePackageSerializer(serializers.ModelSerializer):
    # Read-only so the marketplace package cards (couple side) can show
    # who's selling a package without a second lookup per card.
    agent_name = serializers.CharField(source='agent.name', read_only=True)
    agent_verified = serializers.BooleanField(source='agent.verified', read_only=True)

    # True once this package has ever been proposed/engaged — the vendor
    # dashboard uses this to swap the Delete button for Deactivate, since
    # ProposalItem.package is on_delete=PROTECT and a hard delete would
    # otherwise 500 (see PackageDetailView.perform_destroy).
    has_bookings = serializers.SerializerMethodField()

    class Meta:
        model = ServicePackage
        fields = '__all__'
        # `agent` is set server-side from the authenticated vendor
        # (see PackageListCreateView) — never client-writable.
        read_only_fields = ['agent']

    def get_has_bookings(self, obj):
        from engagements.models import Engagement
        from proposals.models import ProposalItem
        return (
            Engagement.objects.filter(package=obj).exists()
            or ProposalItem.objects.filter(package=obj).exists()
        )

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Package name is required.")
        return value.strip()

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than 0.")
        return value


class AvailabilitySerializer(serializers.ModelSerializer):
    # Fixed: Changed null=True to allow_null=True
    start_time = serializers.TimeField(required=False, allow_null=True)
    end_time = serializers.TimeField(required=False, allow_null=True)

    class Meta:
        model = Availability
        fields = '__all__'
        read_only_fields = ['agent']

    def validate_bookings_json(self, value):
        if value:
            try:
                json.loads(value)
            except (TypeError, ValueError):
                raise serializers.ValidationError("bookings_json must be valid JSON.")
        return value


class PortfolioImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioImage
        fields = '__all__'
        read_only_fields = ['agent']

    def validate_image_url(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Image is required.")
        return value


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = '__all__'


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['vendor']