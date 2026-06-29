from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, CoupleProfile

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display  = ["username", "email", "first_name", "last_name", "role", "is_staff"]
    list_filter   = ["role", "is_staff"]
    fieldsets     = UserAdmin.fieldsets + (("Extra", {"fields": ("role", "phone")}),)

@admin.register(CoupleProfile)
class CoupleProfileAdmin(admin.ModelAdmin):
    list_display  = ["couple_id", "groom", "bride_name", "wedding_date", "verified", "created_at"]
    list_filter   = ["verified", "district"]
    search_fields = ["couple_id", "groom__email", "bride_name"]
    readonly_fields = ["couple_id", "created_at", "updated_at"]
