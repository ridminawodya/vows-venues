from rest_framework import serializers
from .models import Conversation, Message
from django.contrib.auth import get_user_model
User = get_user_model()

class PublicProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'first_name', 'last_name', 'email']
        
class MessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.IntegerField(source='sender.id', read_only=True)

    class Meta:
        model = Message
        fields = ('id', 'sender_id', 'content', 'image', 'read_at', 'created_at')
        read_only_fields = ('id', 'sender_id', 'read_at', 'created_at')


class ConversationListSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ('id', 'other_user', 'last_message', 'unread_count', 'last_message_at')

    def get_other_user(self, obj):
        request = self.context.get('request')
        if request:
            other = obj.other_participant(request.user)
            if other:
                return PublicProfileSerializer(other).data
        return None

    def get_last_message(self, obj):
        last = obj.messages.last()
        return MessageSerializer(last).data if last else None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request:
            return obj.messages.filter(read_at__isnull=True).exclude(sender=request.user).count()
        return 0
