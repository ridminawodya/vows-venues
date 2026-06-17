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

    # Users
    path('users/',                 views.all_users),
    path('users/<int:pk>/action/', views.user_action),
    path('users/<int:pk>/ban/',    views.ban_user),
    path('subadmin/stats/',        views.subadmin_stats),

    # Reports
    path('report/',                views.submit_report),
    path('reports/',               views.get_reports),
    path('reports/<int:pk>/action/', views.action_report),

    # Fraud
    path('fraud/',                 views.get_fraud_flags),

    # Audit
    path('audit/',                 views.get_audit_log),
]