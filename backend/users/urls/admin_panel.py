from django.urls import path
from users.views import AdminUserListView, AdminUserActionView, AdminStatsView

urlpatterns = [
    path('users/', AdminUserListView.as_view(), name='admin-user-list'),
    path('users/<uuid:pk>/action/', AdminUserActionView.as_view(), name='admin-user-action'),
    path('stats/', AdminStatsView.as_view(), name='admin-stats'),
]
