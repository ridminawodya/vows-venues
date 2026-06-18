from django.db import models


class Booking(models.Model):

    customer_name = models.CharField(
        max_length=100,
        null=True,
        blank=True
    )

    email = models.EmailField(
        null=True,
        blank=True
    )


    venue = models.ForeignKey(
        'venues.Venue',
        on_delete=models.CASCADE
    )


    booking_type = models.CharField(
        max_length=50
    )


    status = models.CharField(
        max_length=50,
        default="pending"
    )


    booking_date = models.DateField()


    expires_at = models.DateTimeField()



    def __str__(self):

        return self.customer_name or "Booking"