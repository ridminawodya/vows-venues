from rest_framework import generics, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import Vendor, VendorPackage, VendorCategory, VendorAvailability
from .serializers import (
    VendorSerializer, VendorListSerializer,
    VendorPackageSerializer, VendorCategorySerializer,
    VendorAvailabilitySerializer,
)


class VendorCategoryListView(generics.ListAPIView):
    """GET /api/vendors/categories/"""
    queryset         = VendorCategory.objects.all().order_by("id") # Added ordering here just in case pagination is ever turned on for categories
    serializer_class = VendorCategorySerializer


class VendorListView(generics.ListAPIView):
    """GET /api/vendors/?category=Venue&district=Colombo"""
    # FIX: Added .order_by("id") to make pagination results deterministic
    queryset         = Vendor.objects.filter(is_active=True).select_related("category").order_by("id")
    serializer_class = VendorListSerializer
    filter_backends  = [filters.SearchFilter]
    search_fields    = ["name", "category__name", "district"]

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get("category")
        district = self.request.query_params.get("district")
        if category:
            qs = qs.filter(category__name__iexact=category)
        if district:
            qs = qs.filter(district__iexact=district)
        return qs


class VendorDetailView(generics.RetrieveAPIView):
    """GET /api/vendors/<pk>/"""
    queryset         = Vendor.objects.filter(is_active=True).prefetch_related("packages")
    serializer_class = VendorSerializer


class VendorsByDateView(APIView):
    """
    GET /api/vendors/available/?date=2026-02-14
    Returns vendors NOT booked on the given date.
    """
    def get(self, request):
        date = request.query_params.get("date")
        if not date:
            return Response({"error": "date parameter required"}, status=400)
        
        booked_ids = VendorAvailability.objects.filter(date=date, is_booked=True).values_list("vendor_id", flat=True)
        
        # FIX: Added .order_by("id") here as well to guarantee predictable order when listing available vendors
        qs = Vendor.objects.filter(is_active=True).exclude(id__in=booked_ids).select_related("category").prefetch_related("packages").order_by("id")
        
        return Response(VendorSerializer(qs, many=True).data)