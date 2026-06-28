from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter

from core_proposals.views import MatrimonialProfileViewSet
from wedding_services.views import submit_wedding_request

router = DefaultRouter()
router.register(r'profiles', MatrimonialProfileViewSet, basename='profiles')

urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/', include(router.urls)),

    path(
        'api/wedding-request/',
        submit_wedding_request,
        name='submit_wedding_request'
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)