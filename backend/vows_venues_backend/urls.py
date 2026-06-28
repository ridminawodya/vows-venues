from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    # Legacy anonymous matchmaking (PRESERVED)
    path('api/', include('matchmaking.urls')),
    # New platform APIs
    path('api/auth/', include('users.urls.auth')),
    path('api/profiles/', include('users.urls.profiles')),
    path('api/matches/', include('algorithm_engine.urls')),
    path('api/search/', include('algorithm_engine.search_urls')),
    path('api/messages/', include('messaging.urls')),
    path('api/notifications/', include('notifications_app.urls')),
    path('api/admin-panel/', include('users.urls.admin_panel')),
    path('api/admin-panel/', include('algorithm_engine.admin_urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
