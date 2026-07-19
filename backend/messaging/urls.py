from django.urls import path
from .views import ConversationListCreateView, MessageListSendView

urlpatterns = [
    path('conversations/', ConversationListCreateView.as_view()),
    path('conversations/<uuid:pk>/messages/', MessageListSendView.as_view()),
]