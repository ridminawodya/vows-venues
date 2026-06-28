from rest_framework import serializers
from .models import MatrimonialProfile

class MatrimonialProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = MatrimonialProfile
        fields = "__all__"