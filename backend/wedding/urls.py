# wedding/urls.py

from django.urls import path
from . import views

urlpatterns = [
    # ── Customer Request Submission ──────────────────────────────────────────
    path("wedding-request/", views.wedding_request, name="wedding_request"),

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
]