# wedding/urls.py

from django.urls import path
from . import views
from .views import (ProposeCoupleView, InviteCoupleView, PendingCoupleProposalsView,ConfirmCoupleView, DeclineCoupleView, MyCoupleProfileView,)

urlpatterns = [
    # ── Customer Request Submission ──────────────────────────────────────────
    path("wedding-request/", views.wedding_request, name="wedding_request"),

    path("couple-profile/mine/", MyCoupleProfileView.as_view(), name="my-couple-profile"),

    # ── Admin Dashboard ──────────────────────────────────────────────────────
    path("dashboard/", views.dashboard, name="dashboard"),

    # ── Customer Management ──────────────────────────────────────────────────
    path("customers/", views.list_customers, name="list_customers"),

    # ── Package Matching & Assignment ────────────────────────────────────────
    path("match/<int:customer_id>/", views.package_matching, name="package_matching"),
    path("assign/<int:customer_id>/", views.assign_package, name="assign_package"),

    # ── Vendor Package Management ────────────────────────────────────────────
    path("packages/", views.list_packages, name="list_packages"),
    path("packages/<int:package_id>/", views.manage_package, name="manage_package"),

    path("couple-profile/propose/", ProposeCoupleView.as_view(), name="propose-couple"),
    path("couple-profile/invite/", InviteCoupleView.as_view(), name="invite-couple"),
    path("couple-profile/pending/", PendingCoupleProposalsView.as_view(), name="pending-couples"),
    path("couple-profile/<int:pk>/confirm/", ConfirmCoupleView.as_view(), name="confirm-couple"),
    path("couple-profile/<int:pk>/decline/", DeclineCoupleView.as_view(), name="decline-couple"),
]