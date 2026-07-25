# backend/config/urls.py
from accounts import views as account_views
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
from django.conf import settings
from django.conf.urls.static import static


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

urlpatterns = [
    path('', home, name="home"),
    path('admin/', admin.site.urls),

    # Authentication & User Management Routers
    path('api/auth/', include('accounts.urls')),
    path('api/accounts/profile/<str:couple_id>/', account_views.couple_profile),

    # Domain Feature Core Modules
    path('api/', include('vendors.urls')),
    path('api/', include('wedding.urls')),
    path('api/matchmaking/', include('matchmaking.urls')),
    path('api/', include('profiles.urls')),
    path('api/proposals/', include('proposals.urls')),
    path("api/wedding-services/", include("wedding_services.urls")),
    path("api/settings/", include("account_settings.urls")),
    path('api/payments/', include('payments.urls')),
    path('api/messaging/', include('messaging.urls')),
    path('api/engagements/', include('engagements.urls')),
    # Distinct prefix from vendors.urls' own "notifications/" (that one is
    # vendor-business notifications, keyed on ServiceAgent; this is the
    # general per-user notification feed, keyed on the plain User model).
    path('api/user-notifications/', include('notifications_app.urls')),

    # Commented out until these apps have a local urls.py file created:
    # path('api/', include('venues.urls')),
    # path('api/', include('bookings.urls')),
    # path('api/', include('payments.urls')),
    # path('api/', include('analytics.urls')),
    # path('api/', include('reports.urls')),

    # REST Framework Internal Authorization Router
    path('api-auth/', include('rest_framework.urls')),
]

# Append static media serving block if local DEBUG development mode is active
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)