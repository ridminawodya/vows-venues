from rest_framework import serializers
from .models import VendorCategory, Vendor, VendorPackage, VendorAvailability


class VendorCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model  = VendorCategory
        fields = ["id", "name", "icon"]


class VendorPackageSerializer(serializers.ModelSerializer):
    class Meta:
        model  = VendorPackage
        fields = ["id", "name", "description", "detail", "price", "pax_count", "duration_hrs", "is_active"]


class VendorSerializer(serializers.ModelSerializer):
    category = VendorCategorySerializer(read_only=True)
    packages = VendorPackageSerializer(many=True, read_only=True)

    class Meta:
        model  = Vendor
        fields = ["id", "category", "name", "description", "district", "phone", "email", "rating", "is_active", "packages"]


class VendorListSerializer(serializers.ModelSerializer):
    """Lightweight — no packages, for list views."""
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model  = Vendor
        fields = ["id", "category_name", "name", "description", "district", "rating", "is_active"]


class VendorAvailabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model  = VendorAvailability
        fields = ["id", "vendor", "date", "is_booked"]
