from django.urls import path
from .views import (
    ProposalListView, ProposalDetailView,
    ProposalCreateView, ProposalStatusUpdateView,
    ProposalAcceptSystemView, ProposalRejectView,
)

urlpatterns = [
    path("",                        ProposalListView.as_view()),
    path("create/",                 ProposalCreateView.as_view()),
    path("<int:pk>/",               ProposalDetailView.as_view()),
    path("<int:pk>/status/",        ProposalStatusUpdateView.as_view()),
    path("<int:pk>/accept/",        ProposalAcceptSystemView.as_view()),
    path("<int:pk>/reject/",        ProposalRejectView.as_view()),
]
