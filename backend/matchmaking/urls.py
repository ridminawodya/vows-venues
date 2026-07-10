from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SeekerProfileViewSet

router = DefaultRouter()
router.register(r'profiles', SeekerProfileViewSet, basename='profile')

urlpatterns = [
    path('', include(router.urls)),
]
