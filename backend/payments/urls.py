from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import PaymentViewSet, PayoutListView, PayoutReleaseView, RecordProfileUnlockPaymentView

router = DefaultRouter()
router.register(r'', PaymentViewSet, basename='payment')

# Must come before router.urls — the router's detail route
# (^(?P<pk>[^/.]+)/$) would otherwise swallow the literal "payouts/" /
# "record-profile-unlock/" paths as if pk="payouts" etc.
urlpatterns = [
    path('payouts/', PayoutListView.as_view()),
    path('payouts/<int:pk>/release/', PayoutReleaseView.as_view()),
    path('record-profile-unlock/', RecordProfileUnlockPaymentView.as_view()),
] + router.urls
