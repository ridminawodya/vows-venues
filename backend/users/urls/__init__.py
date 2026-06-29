# backend/users/urls/__init__.py
from django.urls import path, include

urlpatterns = [
    # Explicitly pull routing setups from your sub-modules here
    path('auth/', include('users.urls.auth')),
    path('profiles/', include('users.urls.profiles')),
    path('admin-panel/', include('users.urls.admin_panel')),
]