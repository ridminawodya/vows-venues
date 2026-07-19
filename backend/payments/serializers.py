from rest_framework import serializers
from .models import Payment
 
 
class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['id', 'user', 'booking', 'purpose', 'amount_lkr', 'gateway_ref', 'status', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']
 
 
class PaymentHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['id', 'purpose', 'amount_lkr', 'status', 'created_at']