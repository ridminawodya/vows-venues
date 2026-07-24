from django.contrib import admin

from .models import (
    ServiceCategory,
    CategoryPreferenceField,
    Couple,
    WeddingServiceRequest,
    ServiceUnlock,
    ServicePreference,
    ChatRequest,
    FamilyMember,
    AvailabilityDate,
    BlockedProfile,
)


@admin.register(ServiceCategory)
class ServiceCategoryAdmin(admin.ModelAdmin):
    list_display = ("label", "key", "icon", "order", "is_active")
    list_editable = ("order", "is_active")
    ordering = ("order",)


@admin.register(CategoryPreferenceField)
class CategoryPreferenceFieldAdmin(admin.ModelAdmin):
    list_display = ("category", "key", "label", "order")
    list_filter = ("category",)
    ordering = ("category", "order")


@admin.register(Couple)
class CoupleAdmin(admin.ModelAdmin):
    list_display = ("id", "user_one", "user_two", "matched_at", "is_active")
    list_filter = ("is_active",)


@admin.register(WeddingServiceRequest)
class WeddingServiceRequestAdmin(admin.ModelAdmin):
    list_display = ("full_name", "email", "wedding_date", "status", "created_at")
    list_filter = ("status", "wedding_style", "meal_type")
    search_fields = ("full_name", "email", "phone")
    filter_horizontal = ("services",)


@admin.register(ServiceUnlock)
class ServiceUnlockAdmin(admin.ModelAdmin):
    list_display = ("couple", "user_one_consent", "user_two_consent", "unlocked_at")


@admin.register(ServicePreference)
class ServicePreferenceAdmin(admin.ModelAdmin):
    list_display = ("couple", "category", "user", "updated_at")
    list_filter = ("category",)


@admin.register(ChatRequest)
class ChatRequestAdmin(admin.ModelAdmin):
    list_display = ("from_user", "to_user", "status", "created_at")
    list_filter = ("status",)


@admin.register(FamilyMember)
class FamilyMemberAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "relation", "created_at")


@admin.register(AvailabilityDate)
class AvailabilityDateAdmin(admin.ModelAdmin):
    list_display = ("owner", "date", "created_at")
    list_filter = ("date",)


@admin.register(BlockedProfile)
class BlockedProfileAdmin(admin.ModelAdmin):
    list_display = ("owner", "blocked_user", "created_at")
