from django.contrib import admin
from .models import Payment

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display  = ["id", "proposal", "payment_type", "method", "amount", "status", "paid_at"]
    list_filter   = ["status", "payment_type", "method"]
    readonly_fields = ["created_at", "paid_at"]
