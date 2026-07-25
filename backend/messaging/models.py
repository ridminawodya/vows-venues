import uuid
from django.db import models
from django.conf import settings

from .fields import EncryptedTextField

User = settings.AUTH_USER_MODEL


class Conversation(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    participants = models.ManyToManyField(User, related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)
    last_message_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-last_message_at']

    def __str__(self):
        emails = ', '.join(p.email for p in self.participants.all()[:2])
        return f"Conversation [{emails}]"

    def other_participant(self, user):
        return self.participants.exclude(id=user.id).first()


class Message(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    # Encrypted at rest — see messaging.fields.EncryptedTextField. Every
    # other layer (serializers, views, notifications) still reads/writes
    # this as a plain string; only the DB column holds ciphertext.
    content = EncryptedTextField(blank=True)
    image = models.ImageField(upload_to='message_images/', null=True, blank=True)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.sender.email}: {self.content[:40]}"
