from django.db import models

class AuditLog(models.Model):
    actor_id = models.IntegerField()
    action = models.CharField(max_length=255)
    target = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)


class AnalyticsSnapshot(models.Model):
    snapshot_date = models.DateField()
    metric = models.CharField(max_length=100)
    value = models.FloatField()