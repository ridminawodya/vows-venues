from django.contrib import admin

from .models import (
    AccountPreference,
    FAQItem,
    LegalDocument,
    MatchFilterPreference,
    SavedPaymentMethod,
    SupportTicket,
)


@admin.register(AccountPreference)
class AccountPreferenceAdmin(admin.ModelAdmin):
    list_display = ("user", "language", "theme", "updated_at")
    search_fields = ("user__email",)


@admin.register(MatchFilterPreference)
class MatchFilterPreferenceAdmin(admin.ModelAdmin):
    list_display = ("user", "min_age", "max_age", "preferred_district", "preferred_religion")
    search_fields = ("user__email",)


@admin.register(SavedPaymentMethod)
class SavedPaymentMethodAdmin(admin.ModelAdmin):
    list_display = ("user", "brand", "last4", "exp_month", "exp_year", "is_default")
    search_fields = ("user__email",)


@admin.register(FAQItem)
class FAQItemAdmin(admin.ModelAdmin):
    list_display = ("question", "order", "is_active")
    list_editable = ("order", "is_active")


@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display = ("subject", "user", "status", "created_at")
    list_editable = ("status",)
    search_fields = ("subject", "user__email")


@admin.register(LegalDocument)
class LegalDocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "doc_type", "updated_at")
