from django.urls import path
from users.views import PublicProfileView

urlpatterns = [
    path('<uuid:pk>/', PublicProfileView.as_view(), name='public-profile'),
]
