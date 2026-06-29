from django.urls import path
from .views import (
    VendorCategoryListView, VendorListView,
    VendorDetailView, VendorsByDateView,
)

urlpatterns = [
    path("categories/",  VendorCategoryListView.as_view()),
    path("",             VendorListView.as_view()),
    path("<int:pk>/",    VendorDetailView.as_view()),
    path("available/",   VendorsByDateView.as_view()),
]
