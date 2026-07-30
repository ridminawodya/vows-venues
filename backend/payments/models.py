from django.conf import settings
from django.db import models
from bookings.models import Booking
 
 
class Payment(models.Model):
    PURPOSE_CHOICES = [
        ('booking', 'Vendor Booking'),
        ('photo_unlock', 'Match Photo Unlock'),
        ('profile_unlock', 'Profile Unlock'),
        ('subscription', 'Subscription'),
        ('advance', 'Engagement Advance'),
        ('balance', 'Engagement Balance'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('verified', 'Verified'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]
    PAYOUT_STATUS_CHOICES = [
        ('held', 'Held'),
        ('released', 'Released'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='payments'
    )
    booking = models.ForeignKey(
        Booking, null=True, blank=True, on_delete=models.SET_NULL, related_name='payments'
    )
    # bookings app is unreachable (commented out of config/urls.py) so
    # `booking` above is never actually populated in practice. Real vendor
    # payments (proposal advance/balance) link here instead.
    proposal = models.ForeignKey(
        'proposals.Proposal', null=True, blank=True, on_delete=models.SET_NULL, related_name='payments'
    )
    # Escrow: couple engagement payments are held here (not paid straight to
    # the vendor) until a subadmin releases the payout on the admin dashboard.
    engagement = models.ForeignKey(
        'engagements.Engagement', null=True, blank=True, on_delete=models.SET_NULL, related_name='payments'
    )
    purpose = models.CharField(max_length=30, choices=PURPOSE_CHOICES, default='booking')
    amount_lkr = models.DecimalField(max_digits=10, decimal_places=2)
    gateway_ref = models.CharField(max_length=255, blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    commission_lkr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    vendor_payout_lkr = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payout_status = models.CharField(max_length=20, choices=PAYOUT_STATUS_CHOICES, default='held')
    released_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='released_payouts'
    )
    released_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
 
    class Meta:
        ordering = ['-created_at']
 
    def __str__(self):
        return f"Payment#{self.id} user={self.user_id} {self.purpose} Rs.{self.amount_lkr} ({self.status})"
 
 
class Subscription(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='subscriptions'
    )
    plan = models.CharField(max_length=50)
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=20, default='active')
 
    def __str__(self):
        return f"{self.user_id} — {self.plan} ({self.status})"