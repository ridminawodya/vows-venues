from django.utils import timezone
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from .models import Conversation, Message
from .serializers import ConversationListSerializer, MessageSerializer

User = get_user_model()


class ConversationListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        convos = Conversation.objects.filter(participants=request.user)
        serializer = ConversationListSerializer(convos, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        """Start a new conversation with another user."""
        other_id = request.data.get('user_id')
        try:
            other = User.objects.get(pk=other_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=404)

        # Check if conversation already exists
        existing = Conversation.objects.filter(
            participants=request.user
        ).filter(participants=other)
        if existing.exists():
            convo = existing.first()
        else:
            convo = Conversation.objects.create()
            convo.participants.add(request.user, other)

        return Response({'conversation_id': str(convo.id)}, status=status.HTTP_201_CREATED)


class MessageListSendView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_conversation(self, request, pk):
        try:
            convo = Conversation.objects.get(pk=pk, participants=request.user)
            return convo
        except Conversation.DoesNotExist:
            return None

    def get(self, request, pk):
        convo = self._get_conversation(request, pk)
        if not convo:
            return Response({'error': 'Conversation not found.'}, status=404)
        # Mark incoming messages as read
        convo.messages.filter(read_at__isnull=True).exclude(sender=request.user).update(
            read_at=timezone.now()
        )
        messages = convo.messages.all()
        return Response(MessageSerializer(messages, many=True).data)

    def post(self, request, pk):
        convo = self._get_conversation(request, pk)
        if not convo:
            return Response({'error': 'Conversation not found.'}, status=404)

        serializer = MessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        msg = serializer.save(conversation=convo, sender=request.user)

        convo.last_message_at = timezone.now()
        convo.save(update_fields=['last_message_at'])

        # Notification for the other participant
        try:
            other = convo.other_participant(request.user)
            if other:
                from notifications_app.models import Notification
                Notification.objects.create(
                    user=other,
                    notification_type='message',
                    title='New Message',
                    body=msg.content[:80] if msg.content else 'Sent you a photo.',
                    related_user=request.user,
                )
        except Exception:
            pass

        return Response(MessageSerializer(msg).data, status=status.HTTP_201_CREATED)
