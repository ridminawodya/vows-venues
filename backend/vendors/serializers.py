from rest_framework import serializers
from .models import Review
from .models import Notification

from .models import (
    ServiceAgent,
    ServicePackage,
    Availability,
    PortfolioImage
)



class ServiceAgentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceAgent
        fields = "__all__"


class ServicePackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServicePackage
        fields = "__all__"


class AvailabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Availability
        fields = "__all__"


class PortfolioImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioImage
        fields = "__all__"

class ReviewSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = Review
        fields = "__all__"

class NotificationSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = Notification
        fields = "__all__"