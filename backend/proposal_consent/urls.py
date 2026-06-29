from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    api_root,
    ProposalViewSet,
    FamilyRequirementViewSet,
    UserProfileViewSet,
    NotificationViewSet,
)

router = DefaultRouter()
router.register(r"proposals",    ProposalViewSet,          basename="proposal")
router.register(r"family/requirements", FamilyRequirementViewSet, basename="family-requirement")
router.register(r"profiles",     UserProfileViewSet,       basename="profile")
router.register(r"notifications",NotificationViewSet,      basename="notification")

urlpatterns = [
    path("",  api_root),          # GET /api/  ← TestBackend.tsx health check
    path("", include(router.urls)),
]
