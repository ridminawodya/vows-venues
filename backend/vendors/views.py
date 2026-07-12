from rest_framework.generics import (
    ListAPIView,
    RetrieveUpdateDestroyAPIView,
    ListCreateAPIView
)
from rest_framework import generics

from .models import (
    ServiceAgent,
    ServicePackage,
    Availability,
    PortfolioImage,
    Review,
    Notification
)

from .serializers import (
    ServiceAgentSerializer,
    ServicePackageSerializer,
    AvailabilitySerializer,
    PortfolioImageSerializer,
    ReviewSerializer,
    NotificationSerializer
)

# =========================
# Vendor APIs
# =========================

class VendorListView(ListAPIView):
    serializer_class = ServiceAgentSerializer

    def get_queryset(self):
        queryset = ServiceAgent.objects.all()
        category = self.request.query_params.get("category")
        if category:
            queryset = queryset.filter(category=category)
        return queryset


class VendorDetailView(RetrieveUpdateDestroyAPIView):
    queryset = ServiceAgent.objects.all()
    serializer_class = ServiceAgentSerializer


# =========================
# Package APIs
# =========================

class PackageListCreateView(ListCreateAPIView):
    queryset = ServicePackage.objects.all()
    serializer_class = ServicePackageSerializer


class PackageDetailView(RetrieveUpdateDestroyAPIView):
    queryset = ServicePackage.objects.all()
    serializer_class = ServicePackageSerializer


# =========================
# Availability APIs
# =========================

class AvailabilityListCreateView(ListCreateAPIView):
    queryset = Availability.objects.all()
    serializer_class = AvailabilitySerializer


class AvailabilityDetailView(RetrieveUpdateDestroyAPIView):
    queryset = Availability.objects.all()
    serializer_class = AvailabilitySerializer


# =========================
# Portfolio APIs
# =========================

class PortfolioListCreateView(ListCreateAPIView):
    queryset = PortfolioImage.objects.all()
    serializer_class = PortfolioImageSerializer


class PortfolioDetailView(RetrieveUpdateDestroyAPIView):
    queryset = PortfolioImage.objects.all()
    serializer_class = PortfolioImageSerializer


# =========================
# Review APIs
# =========================

class ReviewListCreateView(ListCreateAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer


class ReviewDetailView(RetrieveUpdateDestroyAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer


# =========================
# Notification APIs
# =========================

class NotificationListCreateView(generics.ListCreateAPIView):
    queryset = Notification.objects.all().order_by("-created_at")
    serializer_class = NotificationSerializer


class NotificationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer