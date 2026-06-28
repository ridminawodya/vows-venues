from django.db import models
from django.contrib.auth.models import User

# --- Notifications Table ---
class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    notification_type = models.CharField(max_length=50) # e.g., "proposal_action", "family_approval"
    message = models.TextField()
    read_flag = models.BooleanField(default=False)
    timestamp = models.DateTimeField(auto_now_add=True)