from django.urls import path

from .views import (
    VendorListView,
    VendorDetailView,

    dashboard_summary,

    PackageListCreateView,
    PackageDetailView,

    AvailabilityListCreateView,
    AvailabilityDetailView,

    PortfolioListCreateView,
    PortfolioDetailView,

    ReviewListCreateView,
    ReviewDetailView,

    NotificationListCreateView,
    NotificationDetailView,
)

urlpatterns = [

    # =========================
    # Vendors
    # =========================

    path(
        "vendors/",
        VendorListView.as_view()
    ),

    path(
        "vendors/<int:pk>/",
        VendorDetailView.as_view()
    ),

    # Dashboard Summary API
    path(
        "vendors/dashboard/<int:vendor_id>/",
        dashboard_summary,
        name="vendor-dashboard-summary"
    ),

    # =========================
    # Packages
    # =========================

    path(
        "packages/",
        PackageListCreateView.as_view()
    ),

    path(
        "packages/<int:pk>/",
        PackageDetailView.as_view()
    ),

    # =========================
    # Availability
    # =========================

    path(
        "availability/",
        AvailabilityListCreateView.as_view()
    ),

    path(
        "availability/<int:pk>/",
        AvailabilityDetailView.as_view()
    ),

    # =========================
    # Portfolio
    # =========================

    path(
        "portfolio/",
        PortfolioListCreateView.as_view()
    ),

    path(
        "portfolio/<int:pk>/",
        PortfolioDetailView.as_view()
    ),

    # =========================
    # Reviews
    # =========================

    path(
        "reviews/",
        ReviewListCreateView.as_view()
    ),

    path(
        "reviews/<int:pk>/",
        ReviewDetailView.as_view()
    ),

    # =========================
    # Notifications
    # =========================

    path(
        "notifications/",
        NotificationListCreateView.as_view(),
        name="notifications"
    ),

    path(
        "notifications/<int:pk>/",
        NotificationDetailView.as_view(),
        name="notification-detail"
    ),

]