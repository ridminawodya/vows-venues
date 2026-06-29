from django.contrib import admin
from .models import Proposal, ProposalItem

class ProposalItemInline(admin.TabularInline):
    model  = ProposalItem
    extra  = 0
    fields = ["package", "price_snapshot"]
    readonly_fields = ["price_snapshot"]

@admin.register(Proposal)
class ProposalAdmin(admin.ModelAdmin):
    list_display  = ["id", "couple", "source", "status", "total", "pencil_expires_at", "created_at"]
    list_filter   = ["status", "source"]
    search_fields = ["couple__couple_id"]
    inlines       = [ProposalItemInline]
    readonly_fields = ["subtotal", "service_fee", "total", "advance_amount", "balance_amount",
                       "pencil_booked_at", "pencil_expires_at"]

@admin.register(ProposalItem)
class ProposalItemAdmin(admin.ModelAdmin):
    list_display = ["proposal", "package", "price_snapshot"]
