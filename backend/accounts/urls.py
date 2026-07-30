from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    # Auth
    path('register/',              views.register),
    path('google/',                views.google_auth),
    path('complete-profile/',      views.complete_profile),
    path('login/',                 views.login),
    path('token/refresh/',         TokenRefreshView.as_view()),
    path('forgot-password/',       views.forgot_password),
    path('reset-password/',        views.reset_password),
    path('me/',                    views.me),
    path('support-agent/',         views.support_agent),

    # KYC
    path('kyc/upload/',            views.kyc_upload),
    path('kyc/status/',            views.kyc_status),
    path('kyc/queue/',             views.kyc_queue),
    path('kyc/<int:pk>/review/',   views.kyc_review),

    # Users
    path('all-users/',                 views.all_users),
    path('users/<int:pk>/',        views.user_detail),
    path('users/<int:pk>/action/', views.user_action),
    path('users/<int:pk>/ban/',    views.ban_user),
    path('subadmin/stats/',        views.subadmin_stats),
    path('subadmin/overview/',     views.subadmin_overview),
    path('subadmin/data-health/',  views.subadmin_data_health),

    # Reports
    path('report/',                views.submit_report),
    path('reports/',               views.get_reports),
    path('reports/<int:pk>/action/', views.action_report),

    # Fraud
    path('fraud-flags/',                 views.get_fraud_flags),

    # Audit
    path('audit/',                 views.get_audit_log),

    # Matches
    path('matches/review-queue/',          views.match_review_queue,   name='match_review_queue'),
    path('matches/review-queue/<int:pk>/', views.review_match_action,  name='review_match_action'),

    # Testimonials (subadmin moderation)
    path('testimonials/queue/',            views.testimonial_queue),
    path('testimonials/<int:pk>/review/',  views.testimonial_review),

    path('profile/<str:couple_id>/', views.couple_profile),

    path('service-mode/', views.set_service_mode),
    
    path('trial-claim/', views.trial_claim_check),
    path('trial-claim/confirm/', views.trial_claim_confirm),
]