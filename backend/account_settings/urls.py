from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AccountDeactivateView,
    AccountDeleteView,
    AccountPreferenceView,
    BillingHistoryView,
    ChangePasswordView,
    ContactInfoView,
    FAQListView,
    LegalDocumentListView,
    MatchFilterPreferenceView,
    MembershipView,
    SavedPaymentMethodViewSet,
    SupportTicketViewSet,
)

router = DefaultRouter()
router.register("payment-methods", SavedPaymentMethodViewSet, basename="saved-payment-method")
router.register("support-tickets", SupportTicketViewSet, basename="support-ticket")

urlpatterns = [
    path("account/contact/", ContactInfoView.as_view(), name="settings-contact-info"),
    path("account/deactivate/", AccountDeactivateView.as_view(), name="settings-account-deactivate"),
    path("account/delete/", AccountDeleteView.as_view(), name="settings-account-delete"),
    path("account/change-password/", ChangePasswordView.as_view(), name="settings-change-password"),
    path("match-preferences/", MatchFilterPreferenceView.as_view(), name="settings-match-preferences"),
    path("preferences/", AccountPreferenceView.as_view(), name="settings-app-preferences"),
    path("membership/", MembershipView.as_view(), name="settings-membership"),
    path("billing-history/", BillingHistoryView.as_view(), name="settings-billing-history"),
    path("faqs/", FAQListView.as_view(), name="settings-faqs"),
    path("legal/", LegalDocumentListView.as_view(), name="settings-legal"),
    path("", include(router.urls)),
]
