"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from venues.views import VenueViewSet
from bookings.views import BookingViewSet

from payments.views import (
    CreatePaymentView,
    VerifyPaymentView,
    PaymentHistoryView
)

from reports.views import (
    PDFReportView,
    CSVReportView
)

from analytics.views import DashboardView

router = DefaultRouter()

router.register(r'venues', VenueViewSet)
router.register(r'bookings', BookingViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),

    # Router APIs
    path('api/', include(router.urls)),

    # Payment APIs
    path(
        'api/payments/create/',
        CreatePaymentView.as_view(),
        name='create-payment'
    ),

    path(
        'api/payments/verify/',
        VerifyPaymentView.as_view(),
        name='verify-payment'
    ),

    path(
        'api/payments/history/',
        PaymentHistoryView.as_view(),
        name='payment-history'
    ),

    # Report APIs
    path(
        'api/reports/pdf/',
        PDFReportView.as_view(),
        name='pdf-report'
    ),

    path(
        'api/reports/csv/',
        CSVReportView.as_view(),
        name='csv-report'
    ),

    # Dashboard API
    path(
        'api/dashboard/',
        DashboardView.as_view(),
        name='dashboard'
    ),
]