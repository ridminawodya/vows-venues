from django.urls import path

from .views import (
    VendorListView,
    VendorDetailView,
    PackageListCreateView,
    PackageDetailView,
    AvailabilityListCreateView,
    AvailabilityDetailView,
    PortfolioListCreateView,
    PortfolioDetailView
)

from .views import (
    ReviewListCreateView,
    ReviewDetailView,
)

urlpatterns = [

    # Vendors
    path(
        "vendors/",
        VendorListView.as_view()
    ),

    path(
        "vendors/<int:pk>/",
        VendorDetailView.as_view()
    ),

    # Packages
    path(
        "packages/",
        PackageListCreateView.as_view()
    ),

    path(
        "packages/<int:pk>/",
        PackageDetailView.as_view()
    ),

    # Availability
    path(
        "availability/",
        AvailabilityListCreateView.as_view()
    ),

    path(
        "availability/<int:pk>/",
        AvailabilityDetailView.as_view()
    ),
    

    path(
       "portfolio/",
       PortfolioListCreateView.as_view()
    ),

    path(
       "portfolio/<int:pk>/",
       PortfolioDetailView.as_view()
    ),
    path(
    "reviews/",
    ReviewListCreateView.as_view()
    ),

    path(
    "reviews/<int:pk>/",
    ReviewDetailView.as_view()
    ),
]