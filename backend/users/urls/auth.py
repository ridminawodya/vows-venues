from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from users.views import (
    PersonasView, RegisterView, LoginView, LogoutView,
    VerifyEmailView, ForgotPasswordView, ResetPasswordView,
    MeView,
    MyProfileView, MyFamilyView, MyReligionView, MyLifestyleView, MyPreferencesView,
    PhotoListUploadView, PhotoDetailView, ProfileCompletionView,
)

urlpatterns = [
    path('personas/', PersonasView.as_view(), name='auth-personas'),
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('verify-email/', VerifyEmailView.as_view(), name='auth-verify-email'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='auth-forgot-password'),
    path('reset-password/', ResetPasswordView.as_view(), name='auth-reset-password'),
    path('me/', MeView.as_view(), name='auth-me'),
    # My profile sections
    path('me/profile/', MyProfileView.as_view(), name='my-profile'),
    path('me/family/', MyFamilyView.as_view(), name='my-family'),
    path('me/religion/', MyReligionView.as_view(), name='my-religion'),
    path('me/lifestyle/', MyLifestyleView.as_view(), name='my-lifestyle'),
    path('me/preferences/', MyPreferencesView.as_view(), name='my-preferences'),
    path('me/photos/', PhotoListUploadView.as_view(), name='my-photos'),
    path('me/photos/<int:pk>/', PhotoDetailView.as_view(), name='my-photo-detail'),
    path('me/completion/', ProfileCompletionView.as_view(), name='my-completion'),
]
