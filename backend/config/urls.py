# backend/config/urls.py

from django.contrib import admin
from django.urls import path, include  # <-- This line was missing!
from django.http import JsonResponse

# ==============================
# Home API Helper
# ==============================
def home(request):
    return JsonResponse({
        "status": "success",
        "message": "Vows & Venues Backend Running Successfully",
        "version": "1.0.0",
        "endpoints": {
            "api": "/api/",
            "admin": "/admin/"
        }
    })

# ==============================
# URL PATTERNS
# ==============================
urlpatterns = [
    # Base Home Endpoint
    path('', home, name="home"),

    # Django Admin Panel
    path('admin/', admin.site.urls),

    # App-Specific Routers (Active apps with built-in urls.py)
    path('api/auth/', include('accounts.urls')),
    path('api/', include('vendors.urls')),
    path('api/', include('wedding.urls')),

    # Commented out until these apps have a local urls.py file created:
    # path('api/', include('venues.urls')),
    # path('api/', include('bookings.urls')),
    # path('api/', include('payments.urls')),
    # path('api/', include('analytics.urls')),   
    # path('api/', include('reports.urls')),

    # Built-in DRF Auth Options for browser login
    path('api-auth/', include('rest_framework.urls')),
]