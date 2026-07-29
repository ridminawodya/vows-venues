from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    ServiceCategoryViewSet,
    ServiceCategoryAdminListCreateView,
    ServiceCategoryAdminDetailView,
    CategoryPreferenceFieldListCreateView,
    CategoryPreferenceFieldDetailView,
    WeddingServiceRequestViewSet,
    ServiceUnlockStatusView,
    ServiceUnlockConsentView,
    ServicePreferenceListView,
    ServicePreferenceDetailView,
    ChatRequestViewSet,
    FamilyMemberViewSet,
    FamilyDashboardView,
    AvailabilityDatesView,
    AvailabilityDateDetailView,
    BlockedProfileViewSet,
    TestimonialViewSet,
    PublicTestimonialListView,
    WeddingEventViewSet,
)

router = DefaultRouter()
router.register("categories", ServiceCategoryViewSet, basename="service-category")
router.register("requests", WeddingServiceRequestViewSet, basename="wedding-service-request")
router.register("chat-requests", ChatRequestViewSet, basename="chat-request")
router.register("family-members", FamilyMemberViewSet, basename="family-member")
router.register("blocked-profiles", BlockedProfileViewSet, basename="blocked-profile")
router.register("testimonials", TestimonialViewSet, basename="testimonial")
router.register("wedding-events", WeddingEventViewSet, basename="wedding-event")

urlpatterns = [
    path("categories-admin/", ServiceCategoryAdminListCreateView.as_view(), name="service-category-admin-list"),
    path("categories-admin/<int:pk>/", ServiceCategoryAdminDetailView.as_view(), name="service-category-admin-detail"),
    path("preference-fields/", CategoryPreferenceFieldListCreateView.as_view(), name="preference-field-list"),
    path("preference-fields/<int:pk>/", CategoryPreferenceFieldDetailView.as_view(), name="preference-field-detail"),
    path("unlock-status/", ServiceUnlockStatusView.as_view(), name="service-unlock-status"),
    path("unlock-status/consent/", ServiceUnlockConsentView.as_view(), name="service-unlock-consent"),
    path("service-preferences/", ServicePreferenceListView.as_view(), name="service-preference-list"),
    path("service-preferences/<int:category_id>/", ServicePreferenceDetailView.as_view(), name="service-preference-detail"),
    path("family-dashboard/", FamilyDashboardView.as_view(), name="family-dashboard"),
    path("availability-dates/", AvailabilityDatesView.as_view(), name="availability-dates"),
    path("availability-dates/<str:date>/", AvailabilityDateDetailView.as_view(), name="availability-date-detail"),
    # Must come before the router include — otherwise DRF's default pk
    # lookup regex would try to match "public" as a testimonial id.
    path("testimonials/public/", PublicTestimonialListView.as_view(), name="testimonial-public"),
    path("", include(router.urls)),
]
