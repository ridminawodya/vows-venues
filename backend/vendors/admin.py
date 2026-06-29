from django.contrib import admin
from .models import VendorCategory, Vendor, VendorPackage, VendorAvailability

@admin.register(VendorCategory)
class VendorCategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "icon"]

class VendorPackageInline(admin.TabularInline):
    model  = VendorPackage
    extra  = 1
    fields = ["name", "detail", "price", "pax_count", "duration_hrs", "is_active"]

@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
    list_display  = ["name", "category", "district", "rating", "is_active"]
    list_filter   = ["category", "is_active", "district"]
    search_fields = ["name", "district"]
    inlines       = [VendorPackageInline]

@admin.register(VendorPackage)
class VendorPackageAdmin(admin.ModelAdmin):
    list_display  = ["name", "vendor", "price", "is_active"]
    list_filter   = ["vendor__category", "is_active"]

@admin.register(VendorAvailability)
class VendorAvailabilityAdmin(admin.ModelAdmin):
    list_display = ["vendor", "date", "is_booked"]
    list_filter  = ["is_booked", "date"]
