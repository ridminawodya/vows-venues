from django.db.models import Avg

from rest_framework.generics import (
    ListAPIView,
    RetrieveUpdateDestroyAPIView,
    ListCreateAPIView,
)

from rest_framework import generics
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import (
    ServiceAgent,
    ServicePackage,
    Availability,
    PortfolioImage,
    Review,
    Notification,
)

from .serializers import (
    ServiceAgentSerializer,
    ServicePackageSerializer,
    AvailabilitySerializer,
    PortfolioImageSerializer,
    ReviewSerializer,
    NotificationSerializer,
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
# Dashboard Summary API
# =========================

@api_view(["GET"])
def dashboard_summary(request, vendor_id):

    try:
        vendor = ServiceAgent.objects.get(id=vendor_id)

    except ServiceAgent.DoesNotExist:

        return Response(
            {"error": "Vendor not found"},
            status=404
        )

    total_packages = ServicePackage.objects.filter(
        agent=vendor
    ).count()

    total_portfolio = PortfolioImage.objects.filter(
        agent=vendor
    ).count()

    total_reviews = Review.objects.filter(
        agent=vendor
    ).count()

    average_rating = (
        Review.objects.filter(agent=vendor)
        .aggregate(avg=Avg("rating"))
        .get("avg")
        or 0
    )

    total_notifications = Notification.objects.filter(
        vendor=vendor
    ).count()

    unread_notifications = Notification.objects.filter(
        vendor=vendor,
        is_read=False
    ).count()

    data = {

        "vendor_name": vendor.name,

        "total_packages": total_packages,

        "portfolio_images": total_portfolio,

        "total_reviews": total_reviews,

        "average_rating": round(
            average_rating,
            1
        ),

        "notifications": total_notifications,

        "unread_notifications": unread_notifications,

        # Booking module එක හදනකම් temporary

        "total_bookings": 0,

        "pending_requests": 0,

        "total_revenue": 0,

    }

    return Response(data)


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