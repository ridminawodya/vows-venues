from django.urls import path
from .views import (
    SuggestionsView, CompatibilityDetailView,
    LikeView, ShortlistView, ShortlistListView, SearchView,
    SurveyWeightListView,
)

urlpatterns = [
    path('suggestions/', SuggestionsView.as_view(), name='match-suggestions'),
    path('shortlisted/', ShortlistListView.as_view(), name='match-shortlisted'),
    path('<uuid:pk>/compatibility/', CompatibilityDetailView.as_view(), name='match-compatibility'),
    path('<uuid:pk>/like/', LikeView.as_view(), name='match-like'),
    path('<uuid:pk>/shortlist/', ShortlistView.as_view(), name='match-shortlist'),
]
