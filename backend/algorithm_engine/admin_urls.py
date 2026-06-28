from django.urls import path
from .views import SurveyWeightListView

urlpatterns = [
    path('weights/', SurveyWeightListView.as_view(), name='admin-weights'),
]
