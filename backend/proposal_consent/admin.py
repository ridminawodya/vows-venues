from django.contrib import admin
from .models import UserProfile, Proposal, FamilyRequirement, Notification

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ["id", "name", "age", "district", "province", "profession", "is_verified"]

@admin.register(Proposal)
class ProposalAdmin(admin.ModelAdmin):
    list_display = ["id", "sender", "receiver", "status", "compatibility_score", "created_at"]
    list_filter = ["status"]

@admin.register(FamilyRequirement)
class FamilyRequirementAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "religion", "province", "education"]

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "type", "title", "read", "created_at"]
    list_filter = ["type", "read"]
