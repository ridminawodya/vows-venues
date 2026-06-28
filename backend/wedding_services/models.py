# backend/wedding/models.py
from django.db import models

class WeddingServiceRequest(models.Model):
    # Customer Details
    full_name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=50)
    wedding_date = models.DateField()
    location = models.CharField(max_length=255, blank=True, null=True)
    guest_count = models.IntegerField(blank=True, null=True)
    budget = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True)
    wedding_style = models.CharField(max_length=100, blank=True, null=True)
    meal_type = models.CharField(max_length=100, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)

    # Boolean Services Checkboxes
    photography = models.BooleanField(default=False)
    catering = models.BooleanField(default=False)
    decoration = models.BooleanField(default=False)
    music = models.BooleanField(default=False)
    makeup = models.BooleanField(default=False)
    venue = models.BooleanField(default=False)
    transport = models.BooleanField(default=False)
    cake = models.BooleanField(default=False)
    dress = models.BooleanField(default=False)
    jewellery = models.BooleanField(default=False)
    planner = models.BooleanField(default=False)
    hall = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Request by {self.full_name} for {self.wedding_date}"