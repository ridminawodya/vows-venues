from django.urls import path
from . import views

urlpatterns = [
    path('register/',              views.register),
    path('verify-otp/',            views.verify_otp),
    path('resend-otp/',            views.resend_otp),
    path('login/',                 views.login),
    path('forgot-password/',       views.forgot_password),
    path('reset-password/',        views.reset_password),
    path('me/',                    views.me),

    path('kyc/upload/',            views.kyc_upload),
    path('kyc/queue/',             views.kyc_queue),
    path('kyc/<int:pk>/review/',   views.kyc_review),
]