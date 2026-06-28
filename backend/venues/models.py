from django.db import models


class Venue(models.Model):

    venue_name = models.CharField(
        max_length=255
    )

    location = models.TextField()


    capacity = models.IntegerField()


    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )


    description = models.TextField()


    status = models.CharField(
        max_length=20
    )


    def __str__(self):
        return self.venue_name