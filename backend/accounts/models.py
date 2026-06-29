from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Extended user — couples and admins share this model."""
    ROLE_COUPLE = "couple"
    ROLE_ADMIN  = "admin"
    ROLE_VENDOR = "vendor"
    ROLE_CHOICES = [
        (ROLE_COUPLE, "Couple"),
        (ROLE_ADMIN,  "Admin"),
        (ROLE_VENDOR, "Vendor"),
    ]
    role  = models.CharField(max_length=10, choices=ROLE_CHOICES, default=ROLE_COUPLE)
    phone = models.CharField(max_length=20, blank=True)

    class Meta:
        db_table = "auth_user"

    def __str__(self):
        return f"{self.username} ({self.role})"


class CoupleProfile(models.Model):
    """One profile per couple — linked to two User accounts (groom + bride)."""
    couple_id       = models.CharField(max_length=20, unique=True)   # WL-2024-XXXX
    groom           = models.OneToOneField(User, on_delete=models.CASCADE, related_name="groom_profile")
    bride_name      = models.CharField(max_length=100)
    bride_email     = models.EmailField(blank=True)
    wedding_date    = models.DateField(null=True, blank=True)
    guest_count     = models.PositiveIntegerField(default=0)
    budget_min      = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    budget_max      = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    special_notes   = models.TextField(blank=True)
    district        = models.CharField(max_length=100, blank=True)
    verified        = models.BooleanField(default=False)
    created_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "couple_profile"

    def __str__(self):
        return f"{self.couple_id} — {self.groom.get_full_name()} & {self.bride_name}"

    @property
    def display_name(self):
        return f"{self.groom.first_name} & {self.bride_name.split()[0]}"
