<<<<<<< HEAD
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/', include('vendors.urls')),
=======
# project_name/urls.py

from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse

from rest_framework.routers import DefaultRouter


# ==============================
# ViewSets
# ==============================

from users.views import UserViewSet
from venues.views import VenueViewSet
from bookings.views import BookingViewSet
from payments.views import PaymentViewSet
from reports.views import ReportViewSet

from analytics.views import DashboardView



# ==============================
# Home API
# ==============================

def home(request):

    return JsonResponse({

        "status": "success",

        "message":
        "Vows & Venues Backend Running Successfully",

        "version": "1.0.0",

        "endpoints": {

            "api_v1":
            "/api/v1/",

            "wedding_request":
            "/api/wedding-request/",

            "admin":
            "/admin/"

        }

    })





# ==============================
# DRF Router
# ==============================


router = DefaultRouter()



router.register(
    r'users',
    UserViewSet,
    basename='users'
)



router.register(
    r'venues',
    VenueViewSet,
    basename='venues'
)



router.register(
    r'bookings',
    BookingViewSet,
    basename='bookings'
)



router.register(
    r'payments',
    PaymentViewSet,
    basename='payments'
)



router.register(
    r'reports',
    ReportViewSet,
    basename='reports'
)





# ==============================
# URL PATTERNS
# ==============================


urlpatterns = [


    # --------------------------
    # Home
    # --------------------------

    path(
        '',
        home,
        name="home"
    ),




    # --------------------------
    # Django Admin
    # --------------------------

    path(
        'admin/',
        admin.site.urls
    ),





    # --------------------------
    # Main REST API
    # --------------------------

    path(

        'api/',

        include(
            router.urls
        )

    ),





    # --------------------------
    # Dashboard API
    # --------------------------

    path(

        'api/v1/dashboard/',

        DashboardView.as_view(),

        name="dashboard"

    ),





    # --------------------------
    # Wedding Package System
    # THIS FIXES YOUR ERROR
    # --------------------------

    path(

        'api/',

        include(
            'wedding.urls'
        )

    ),





    # --------------------------
    # DRF Login
    # --------------------------

    path(

        'api-auth/',

        include(
            'rest_framework.urls'
        )

    ),



>>>>>>> origin/feature/dev5-bookings-admin
]