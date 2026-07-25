from django.db import models
from django.conf import settings
import random
from django.utils import timezone

class CoupleProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="couple_profile"
    )

    partner_user = models.ForeignKey(
         settings.AUTH_USER_MODEL,
         on_delete=models.SET_NULL,
        null=True, blank=True,
         related_name="partner_couple_profile"
     )
    # Set when an invite targets an email with no account yet — partner_user
    # stays null until someone registers with this exact email, at which
    # point registration links them here automatically (see accounts.views
    # register()/google_auth()) and this is cleared.
    partner_email = models.EmailField(blank=True, default="")

    STATUS_CHOICES = [('pending', 'Pending'), ('confirmed', 'Confirmed')]

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    couple_id      = models.CharField(max_length=30, unique=True)
    groom_name     = models.CharField(max_length=150, blank=True, default="")
    groom_email    = models.EmailField(blank=True, default="")
    bride_name     = models.CharField(max_length=150, blank=True, default="")
    bride_email    = models.EmailField(blank=True, default="")
    wedding_date   = models.DateField(null=True, blank=True)
    guest_count    = models.PositiveIntegerField(default=0)
    budget_min     = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    budget_max     = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    special_notes  = models.TextField(blank=True, default="")
    district       = models.CharField(max_length=50, blank=True, default="")
    verified       = models.BooleanField(default=False)
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    @property
    def display_name(self):
        names = [n for n in (self.bride_name, self.groom_name) if n]
        return " & ".join(names) if names else self.user.email

    def __str__(self):
        return f"{self.couple_id} ({self.user.email})"
    
    @staticmethod
    def generate_couple_id():
        while True:
            candidate = f"WL-{timezone.now().year}-{random.randint(1000, 9999)}"
            if not CoupleProfile.objects.filter(couple_id=candidate).exists():
                return candidate

class CustomerRequirement(models.Model):
    # Set when the submitter is logged in (this endpoint also accepts
    # anonymous submissions, so it stays nullable).
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='wedding_customer_requirements'
    )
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
    # Set when this package corresponds to a real onboarded vendor — lets
    # this catalog (used by the admin match/assign flow) be cross-referenced
    # against the vendor's actual profile, availability, and reviews rather
    # than only existing as a free-text vendor_name here.
    agent = models.ForeignKey(
        'vendors.ServiceAgent', null=True, blank=True, on_delete=models.SET_NULL, related_name='wedding_packages'
    )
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
    

    