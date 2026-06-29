from django.urls import path
from .views import CoupleProfileDetailView, CoupleProfileUpdateView, CoupleListView

urlpatterns = [
    path("couples/",                        CoupleListView.as_view()),
    path("profile/<str:couple_id>/",        CoupleProfileDetailView.as_view()),
    path("profile/<str:couple_id>/update/", CoupleProfileUpdateView.as_view()),
]
