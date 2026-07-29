import uuid
from django.db import models
from django.conf import settings
User = settings.AUTH_USER_MODEL


class Notification(models.Model):
    TYPE_CHOICES = [
        ('like', 'Like'),
        ('message', 'Message'),
        ('match', 'Match'),
        ('system', 'System'),
        ('approval', 'Account Approved'),
        ('engagement', 'Engagement Update'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    notification_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='system')
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    is_read = models.BooleanField(default=False)
    related_user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name='triggered_notifications'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.notification_type}] {self.title} → {self.user.email}"
