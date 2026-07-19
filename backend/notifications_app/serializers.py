from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Notification

User = get_user_model()


class PublicProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'first_name', 'last_name', 'email']


class NotificationSerializer(serializers.ModelSerializer):
    related_user_data = PublicProfileSerializer(source='related_user', read_only=True)

    class Meta:
        model = Notification
        fields = ('id', 'notification_type', 'title', 'body', 'is_read', 'related_user_data', 'created_at')
