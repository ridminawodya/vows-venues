from django.urls import path
from .views import (
    CouplePreferenceView, RunMatchingView,
    MatchResultsView, FormResponseImportView,
)

urlpatterns = [
    path("preferences/<str:couple_id>/", CouplePreferenceView.as_view()),
    path("run/<str:couple_id>/",         RunMatchingView.as_view()),
    path("results/<str:couple_id>/",     MatchResultsView.as_view()),
    path("import/",                      FormResponseImportView.as_view()),
]
