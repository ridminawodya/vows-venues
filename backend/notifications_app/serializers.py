from rest_framework import serializers
from .models import Notification
from users.serializers import PublicProfileSerializer


class NotificationSerializer(serializers.ModelSerializer):
    related_user_data = PublicProfileSerializer(source='related_user', read_only=True)

    class Meta:
        model = Notification
        fields = ('id', 'notification_type', 'title', 'body', 'is_read', 'related_user_data', 'created_at')
