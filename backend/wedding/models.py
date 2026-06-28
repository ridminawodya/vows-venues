from django.db import models

class CustomerRequirement(models.Model):
    # Personal info
    full_name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    wedding_date = models.DateField()
    location = models.CharField(max_length=200, blank=True)
    guest_count = models.PositiveIntegerField(default=0)
    budget = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    wedding_style = models.CharField(max_length=100, blank=True)
    meal_type = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)

    # Services (Boolean fields)
    venue = models.BooleanField(default=False)
    catering = models.BooleanField(default=False)
    photography = models.BooleanField(default=False)
    decoration = models.BooleanField(default=False)
    music = models.BooleanField(default=False)
    makeup = models.BooleanField(default=False)
    transport = models.BooleanField(default=False)
    cake = models.BooleanField(default=False)
    dress = models.BooleanField(default=False)
    jewellery = models.BooleanField(default=False)
    planner = models.BooleanField(default=False)
    hall = models.BooleanField(default=False)

    # Admin tracking
    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Matched", "Matched"),
        ("Assigned", "Assigned"),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    assigned_package = models.ForeignKey(
        "VendorPackage", null=True, blank=True, on_delete=models.SET_NULL, related_name="assignments"
    )
    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.full_name} ({self.status})"

class VendorPackage(models.Model):
    vendor_name = models.CharField(max_length=200)
    package_name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    capacity = models.PositiveIntegerField()
    location = models.CharField(max_length=200, blank=True)
    contact = models.EmailField(blank=True)
    rating = models.FloatField(default=0.0)

    # Services offered
    venue = models.BooleanField(default=False)
    catering = models.BooleanField(default=False)
    photography = models.BooleanField(default=False)
    decoration = models.BooleanField(default=False)
    music = models.BooleanField(default=False)
    makeup = models.BooleanField(default=False)
    transport = models.BooleanField(default=False)
    cake = models.BooleanField(default=False)
    dress = models.BooleanField(default=False)
    jewellery = models.BooleanField(default=False)
    planner = models.BooleanField(default=False)
    hall = models.BooleanField(default=False)

    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    submitted_date = models.DateField(auto_now_add=True)

    def __str__(self):
        return f"{self.package_name} by {self.vendor_name}"