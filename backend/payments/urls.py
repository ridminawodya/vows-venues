from django.urls import path
from .views import PaymentListView, PaymentInitiateView, PaymentConfirmView, PaymentDetailView

urlpatterns = [
    path("",                    PaymentListView.as_view()),
    path("initiate/",           PaymentInitiateView.as_view()),
    path("<int:pk>/",           PaymentDetailView.as_view()),
    path("<int:pk>/confirm/",   PaymentConfirmView.as_view()),
]
