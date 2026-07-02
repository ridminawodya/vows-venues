from django.urls import path
from rest_framework.routers import DefaultRouter
from profiles.views import (
    ProfileDetailView, HardConstraintViewSet, SoftPreferenceViewSet,
    HoroscopeView, MatchListView, MatchRecomputeView, PoolSizeEstimateView,
    TeaserCountView, UserActionCreateView,
)

router = DefaultRouter()
router.register(r'constraints', HardConstraintViewSet, basename='constraint')
router.register(r'preferences', SoftPreferenceViewSet, basename='preference')

urlpatterns = [
    path('profile/', ProfileDetailView.as_view(), name='profile-detail'),
    path('horoscope/', HoroscopeView.as_view(), name='horoscope-detail'),
    path('matches/', MatchListView.as_view(), name='match-list'),
    path('matches/recompute/', MatchRecomputeView.as_view(), name='match-recompute'),
    path('constraints/estimate-pool/', PoolSizeEstimateView.as_view(), name='estimate-pool'),
    path('matchmaking/teaser-count/', TeaserCountView.as_view(), name='teaser-count'),
    path('actions/', UserActionCreateView.as_view(), name='user-action-create'),
] + router.urls