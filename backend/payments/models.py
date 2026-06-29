from django.db import models


class Payment(models.Model):
    TYPE_ADVANCE = "advance"
    TYPE_BALANCE = "balance"
    TYPE_CHOICES = [(TYPE_ADVANCE, "Advance"), (TYPE_BALANCE, "Balance")]

    METHOD_EZCASH = "ezcash"
    METHOD_BANK   = "bank"
    METHOD_CARD   = "card"
    METHOD_CHOICES = [
        (METHOD_EZCASH, "eZ Cash"),
        (METHOD_BANK,   "Bank Transfer"),
        (METHOD_CARD,   "Card"),
    ]

    STATUS_PENDING   = "pending"
    STATUS_SUCCESS   = "success"
    STATUS_FAILED    = "failed"
    STATUS_REFUNDED  = "refunded"
    STATUS_CHOICES = [
        (STATUS_PENDING,  "Pending"),
        (STATUS_SUCCESS,  "Success"),
        (STATUS_FAILED,   "Failed"),
        (STATUS_REFUNDED, "Refunded"),
    ]

    proposal       = models.ForeignKey("proposals.Proposal", on_delete=models.CASCADE, related_name="payments")
    payment_type   = models.CharField(max_length=10, choices=TYPE_CHOICES)
    method         = models.CharField(max_length=10, choices=METHOD_CHOICES)
    amount         = models.DecimalField(max_digits=12, decimal_places=2)
    status         = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_PENDING)
    reference      = models.CharField(max_length=200, blank=True)   # bank ref / mobile no
    gateway_ref    = models.CharField(max_length=200, blank=True)   # payment gateway txn id
    paid_at        = models.DateTimeField(null=True, blank=True)
    notes          = models.TextField(blank=True)
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "payment"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Payment #{self.pk} — {self.payment_type} {self.amount} [{self.status}]"
