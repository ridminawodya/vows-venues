# backend/matchmaking/urls.py
from django.urls import path
from .views import SaveProfileAndPreferencesView, MatchFeedAndAdvancedFilterView

urlpatterns = [
    # Primary registration endpoint mapped to your Next.js wizard fetch call
    path('register/', SaveProfileAndPreferencesView.as_view(), name='register'),
    
    # Backward compatibility fallback path
    path('profile-setup/', SaveProfileAndPreferencesView.as_view(), name='profile-setup'),
    
    # Dashboard matching feed path
    path('matches/', MatchFeedAndAdvancedFilterView.as_view(), name='matches-feed'),
]