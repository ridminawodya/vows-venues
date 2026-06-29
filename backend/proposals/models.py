from django.db import models
from django.utils import timezone
from datetime import timedelta
from django.conf import settings


class Proposal(models.Model):
    """
    A proposal links a couple to a set of vendor packages.
    source=system → admin-curated
    source=couple → built by couple through vendor browser
    """
    SOURCE_SYSTEM = "system"
    SOURCE_COUPLE = "couple"
    SOURCE_CHOICES = [(SOURCE_SYSTEM, "System"), (SOURCE_COUPLE, "Couple")]

    STATUS_PENDING       = "pending"
    STATUS_UNDER_REVIEW  = "under_review"
    STATUS_ACCEPTED      = "accepted"
    STATUS_REJECTED      = "rejected"
    STATUS_PENCIL_BOOKED = "pencil_booked"
    STATUS_CONFIRMED     = "confirmed"
    STATUS_CANCELLED     = "cancelled"
    STATUS_CHOICES = [
        (STATUS_PENDING,       "Pending"),
        (STATUS_UNDER_REVIEW,  "Under review"),
        (STATUS_ACCEPTED,      "Accepted"),
        (STATUS_REJECTED,      "Rejected"),
        (STATUS_PENCIL_BOOKED, "Pencil booked"),
        (STATUS_CONFIRMED,     "Confirmed"),
        (STATUS_CANCELLED,     "Cancelled"),
    ]

    couple          = models.ForeignKey("accounts.CoupleProfile", on_delete=models.CASCADE, related_name="proposals")
    source          = models.CharField(max_length=10, choices=SOURCE_CHOICES, default=SOURCE_SYSTEM)
    status          = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    couple_notes    = models.TextField(blank=True)
    admin_notes     = models.TextField(blank=True)

    subtotal        = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    service_fee     = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total           = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    advance_amount  = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    balance_amount  = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    # Pencil booking: auto-expire after PENCIL_BOOKING_HOURS
    pencil_booked_at = models.DateTimeField(null=True, blank=True)
    pencil_expires_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "proposal"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Proposal #{self.pk} — {self.couple} [{self.status}]"

    def compute_totals(self):
        from django.conf import settings
        from decimal import Decimal
        subtotal = sum(item.package.price for item in self.items.all())
        fee      = subtotal * Decimal(str(settings.SERVICE_FEE_RATE))
        total    = subtotal + fee
        advance  = total * Decimal(str(settings.ADVANCE_FRACTION))
        self.subtotal       = subtotal
        self.service_fee    = fee
        self.total          = total
        self.advance_amount = advance
        self.balance_amount = total - advance

    def set_pencil_booked(self):
        self.status           = self.STATUS_PENCIL_BOOKED
        self.pencil_booked_at = timezone.now()
        self.pencil_expires_at = timezone.now() + timedelta(hours=settings.PENCIL_BOOKING_HOURS)

    @property
    def hours_remaining(self):
        if not self.pencil_expires_at:
            return None
        delta = self.pencil_expires_at - timezone.now()
        return max(0, int(delta.total_seconds() / 3600))

    @property
    def is_expired(self):
        if not self.pencil_expires_at:
            return False
        return timezone.now() > self.pencil_expires_at


class ProposalItem(models.Model):
    """A single vendor package line inside a proposal."""
    proposal = models.ForeignKey(Proposal, on_delete=models.CASCADE, related_name="items")
    package  = models.ForeignKey("vendors.VendorPackage", on_delete=models.PROTECT)
    # Snapshot price at time of proposal (so edits to package don't change history)
    price_snapshot = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        db_table = "proposal_item"

    def save(self, *args, **kwargs):
        if not self.price_snapshot:
            self.price_snapshot = self.package.price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.proposal_id} → {self.package}"
