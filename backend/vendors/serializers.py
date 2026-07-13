from rest_framework import serializers
from .models import ServiceAgent, ServicePackage, Availability, PortfolioImage, Review, Notification

class ServiceAgentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceAgent
        fields = '__all__'


class ServicePackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServicePackage
        fields = '__all__'


class AvailabilitySerializer(serializers.ModelSerializer):
    # Fixed: Changed null=True to allow_null=True
    start_time = serializers.TimeField(required=False, allow_null=True)
    end_time = serializers.TimeField(required=False, allow_null=True)

    class Meta:
        model = Availability
        fields = '__all__'


class PortfolioImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioImage
        fields = '__all__'


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = '__all__'


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'