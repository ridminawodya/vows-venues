from django.db import models
from bookings.models import Booking

class Payment(models.Model):
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE
    )

    amount_lkr = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    gateway_ref = models.CharField(max_length=255)
    status = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)


class Subscription(models.Model):
    user_id = models.IntegerField()
    plan = models.CharField(max_length=50)
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=20)