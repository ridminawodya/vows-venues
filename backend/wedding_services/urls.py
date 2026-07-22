from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    ServiceCategoryViewSet,
    WeddingServiceRequestViewSet,
    ServiceUnlockStatusView,
    ServiceUnlockConsentView,
    ServicePreferenceListView,
    ServicePreferenceDetailView,
    ChatRequestViewSet,
    FamilyMemberViewSet,
    FamilyDashboardView,
    BlockedProfileViewSet,
)

router = DefaultRouter()
router.register("categories", ServiceCategoryViewSet, basename="service-category")
router.register("requests", WeddingServiceRequestViewSet, basename="wedding-service-request")
router.register("chat-requests", ChatRequestViewSet, basename="chat-request")
router.register("family-members", FamilyMemberViewSet, basename="family-member")
router.register("blocked-profiles", BlockedProfileViewSet, basename="blocked-profile")

urlpatterns = [
    path("unlock-status/", ServiceUnlockStatusView.as_view(), name="service-unlock-status"),
    path("unlock-status/consent/", ServiceUnlockConsentView.as_view(), name="service-unlock-consent"),
    path("service-preferences/", ServicePreferenceListView.as_view(), name="service-preference-list"),
    path("service-preferences/<int:category_id>/", ServicePreferenceDetailView.as_view(), name="service-preference-detail"),
    path("family-dashboard/", FamilyDashboardView.as_view(), name="family-dashboard"),
    path("", include(router.urls)),
]
