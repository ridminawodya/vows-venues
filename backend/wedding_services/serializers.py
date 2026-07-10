from rest_framework import serializers
# Change 'WeddingService' to 'WeddingServiceRequest'
from .models import WeddingServiceRequest  

class WeddingServiceRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = WeddingServiceRequest  # Make sure this matches too
        fields = '__all__'