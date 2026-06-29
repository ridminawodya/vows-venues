from rest_framework import serializers
from .models import CouplePreference, VendorScore, FormResponse


class CouplePreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model  = CouplePreference
        fields = [
            "id", "couple",
            "req_religion", "req_caste", "req_age_min", "req_age_max", "req_district",
            "w_venue_capacity", "w_photography", "w_catering_style",
            "w_music_type", "w_decor_style", "w_budget_strict",
            "prefers_outdoor", "prefers_traditional",
            "prefers_vegetarian", "prefers_live_music",
            "updated_at",
        ]
        read_only_fields = ["id", "couple", "updated_at"]


class VendorScoreSerializer(serializers.ModelSerializer):
    package_name  = serializers.CharField(source="package.name", read_only=True)
    vendor_name   = serializers.CharField(source="package.vendor.name", read_only=True)
    category_name = serializers.CharField(source="package.vendor.category.name", read_only=True)
    price         = serializers.DecimalField(source="package.price", max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model  = VendorScore
        fields = [
            "id", "package", "package_name", "vendor_name", "category_name", "price",
            "hard_pass", "soft_score", "final_score", "score_breakdown", "computed_at",
        ]


class FormResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model  = FormResponse
        fields = ["id", "response_id", "submitted_at", "processed", "couple_profile", "created_at"]
        read_only_fields = ["id", "created_at"]
