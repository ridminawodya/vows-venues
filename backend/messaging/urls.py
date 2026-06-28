from django.urls import path
from .views import ConversationListCreateView, MessageListSendView

urlpatterns = [
    path('', ConversationListCreateView.as_view(), name='conversation-list'),
    path('<uuid:pk>/', MessageListSendView.as_view(), name='message-list-send'),
]
