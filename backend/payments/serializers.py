from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Payment
        fields = [
            "id", "proposal", "payment_type", "method", "amount",
            "status", "reference", "gateway_ref", "paid_at", "notes", "created_at",
        ]
        read_only_fields = ["id", "status", "gateway_ref", "paid_at", "created_at"]


class PaymentInitiateSerializer(serializers.Serializer):
    """Couple initiates a payment."""
    proposal_id  = serializers.IntegerField()
    payment_type = serializers.ChoiceField(choices=Payment.TYPE_CHOICES)
    method       = serializers.ChoiceField(choices=Payment.METHOD_CHOICES)
    reference    = serializers.CharField(max_length=200)
    notes        = serializers.CharField(required=False, allow_blank=True)


class PaymentConfirmSerializer(serializers.Serializer):
    """Simulate gateway callback — mark payment success."""
    gateway_ref = serializers.CharField(max_length=200)
