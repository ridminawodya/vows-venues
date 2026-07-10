from django.db import models
from venues.models import Venue


class Booking(models.Model):

    BOOKING_TYPES = (
        ("pencil", "Pencil Booking"),
        ("confirmed", "Confirmed Booking"),
    )


    STATUS = (
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("expired", "Expired"),
    )


    venue = models.ForeignKey(
        Venue,
        on_delete=models.CASCADE,
        related_name="bookings"
    )


    customer_name = models.CharField(
        max_length=255,
        null=True,
        blank=True
    )


    email = models.EmailField(
        null=True,
        blank=True
    )


    booking_type = models.CharField(
        max_length=20,
        choices=BOOKING_TYPES,
        default="pencil"
    )


    booking_date = models.DateField(
        null=True,
        blank=True
    )


    status = models.CharField(
        max_length=20,
        choices=STATUS,
        default="pending"
    )


    expires_at = models.DateTimeField(
        null=True,
        blank=True
    )


    created_at = models.DateTimeField(
        auto_now_add=True,
        null=True
    )


    updated_at = models.DateTimeField(
        auto_now=True,
        null=True
    )


    def __str__(self):

        return self.customer_name or "Booking"