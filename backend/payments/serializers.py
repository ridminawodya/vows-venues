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


class PayoutSerializer(serializers.ModelSerializer):
    """Escrow payout rows for the admin/subadmin dashboard — an engagement
    payment plus enough context (who, for what, how much) to decide
    whether to release it to the vendor."""
    vendor_id = serializers.SerializerMethodField()
    vendor_name = serializers.SerializerMethodField()
    category_label = serializers.SerializerMethodField()
    couple_names = serializers.SerializerMethodField()
    released_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            'id', 'engagement', 'purpose', 'amount_lkr', 'commission_lkr', 'vendor_payout_lkr',
            'payout_status', 'released_by_name', 'released_at', 'created_at',
            'vendor_id', 'vendor_name', 'category_label', 'couple_names',
        ]

    def get_vendor_id(self, obj):
        return obj.engagement.agent_id if obj.engagement else None

    def get_vendor_name(self, obj):
        return obj.engagement.agent.name if obj.engagement else None

    def get_category_label(self, obj):
        return obj.engagement.category.label if obj.engagement else None

    def get_couple_names(self, obj):
        if not obj.engagement:
            return None
        couple = obj.engagement.couple
        one = couple.user_one.get_full_name() or couple.user_one.email
        two = couple.user_two.get_full_name() or couple.user_two.email
        return f"{one} & {two}"

    def get_released_by_name(self, obj):
        if not obj.released_by:
            return None
        return obj.released_by.get_full_name() or obj.released_by.email
