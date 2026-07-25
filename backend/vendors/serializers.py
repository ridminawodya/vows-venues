from rest_framework import serializers
from .models import ServiceAgent, ServicePackage, Availability, PortfolioImage, Review, Notification, VendorCategory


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


class ServicePackageSerializer(serializers.ModelSerializer):
    # Read-only so the marketplace package cards (couple side) can show
    # who's selling a package without a second lookup per card.
    agent_name = serializers.CharField(source='agent.name', read_only=True)
    agent_verified = serializers.BooleanField(source='agent.verified', read_only=True)

    class Meta:
        model = ServicePackage
        fields = '__all__'
        # `agent` is set server-side from the authenticated vendor
        # (see PackageListCreateView) — never client-writable.
        read_only_fields = ['agent']


class AvailabilitySerializer(serializers.ModelSerializer):
    # Fixed: Changed null=True to allow_null=True
    start_time = serializers.TimeField(required=False, allow_null=True)
    end_time = serializers.TimeField(required=False, allow_null=True)

    class Meta:
        model = Availability
        fields = '__all__'
        read_only_fields = ['agent']


class PortfolioImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioImage
        fields = '__all__'
        read_only_fields = ['agent']


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = '__all__'


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['vendor']