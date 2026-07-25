from datetime import timedelta

from django.db import models
from django.utils import timezone

# Default couple/vendor split for an engagement's total — kept as a local
# constant rather than a settings.* lookup, since proposals.models mirrors
# this pattern via settings.ADVANCE_FRACTION but that setting is never
# actually defined in config/settings.py (a pre-existing bug there).
ADVANCE_FRACTION = 0.3

DEFAULT_TIMELINE_DAYS = 30


class Engagement(models.Model):
    # requested -> offered -> (held ->)? in_progress -> completed
    #                                  \-> cancelled / expired
    STATUS_REQUESTED = "requested"
    STATUS_OFFERED = "offered"
    STATUS_HELD = "held"
    STATUS_IN_PROGRESS = "in_progress"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"
    STATUS_EXPIRED = "expired"
    STATUS_CHOICES = [
        (STATUS_REQUESTED, "Requested"),
        (STATUS_OFFERED, "Offered"),
        (STATUS_HELD, "Held"),
        (STATUS_IN_PROGRESS, "In progress"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_CANCELLED, "Cancelled"),
        (STATUS_EXPIRED, "Expired"),
    ]

    couple = models.ForeignKey(
        "wedding_services.Couple", related_name="engagements", on_delete=models.CASCADE
    )
    category = models.ForeignKey(
        "wedding_services.ServiceCategory", related_name="engagements", on_delete=models.CASCADE
    )
    agent = models.ForeignKey(
        "vendors.ServiceAgent", related_name="engagements", on_delete=models.CASCADE
    )
    package = models.ForeignKey(
        "vendors.ServicePackage", related_name="engagements",
        on_delete=models.SET_NULL, null=True, blank=True,
    )

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_REQUESTED)

    # Couple's free-text ask at request time, and the vendor's free-text
    # reply with their final offer — the only "communication" between the
    # two sides, since there's no chat here (see EngagementChecklist for
    # the structured back-and-forth instead).
    customization_notes = models.TextField(blank=True, default="")
    offer_notes = models.TextField(blank=True, default="")

    # Set when the couple pencil-books the vendor's offer; cleared once
    # they actually pay. A held engagement blocks its package from being
    # requested/held by anyone else until this passes (see
    # views._expire_stale_holds, which lazily flips status to `expired`
    # on read — there's no scheduled task infra in this project).
    hold_expires_at = models.DateTimeField(null=True, blank=True)

    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    advance_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    balance_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    advance_paid = models.BooleanField(default=False)
    balance_paid = models.BooleanField(default=False)

    # How many days the vendor commits to completing every milestone in,
    # counted from `start_date` (set once the advance is paid).
    timeline_days = models.PositiveIntegerField(default=DEFAULT_TIMELINE_DAYS)
    start_date = models.DateTimeField(null=True, blank=True)
    due_date = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("couple", "category")
        ordering = ["-created_at"]

    def __str__(self):
        return f"Engagement #{self.pk}: {self.couple} x {self.agent} ({self.category})"

    def compute_totals(self, total=None):
        from decimal import Decimal
        if total is None:
            total = self.package.price if self.package else Decimal("0")
        self.total_amount = total
        self.advance_amount = (total * Decimal(str(ADVANCE_FRACTION))).quantize(Decimal("0.01"))
        self.balance_amount = total - self.advance_amount

    def start(self):
        self.status = self.STATUS_IN_PROGRESS
        self.start_date = timezone.now()
        self.due_date = self.start_date + timedelta(days=self.timeline_days)


class Milestone(models.Model):
    STATUS_PENDING = "pending"
    STATUS_DONE = "done"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_DONE, "Done"),
    ]

    engagement = models.ForeignKey(Engagement, related_name="milestones", on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    order = models.PositiveIntegerField(default=0)
    # Days from the engagement's start_date this milestone is expected by.
    due_offset_days = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["order"]

    def __str__(self):
        return f"{self.title} ({self.engagement_id})"

    @property
    def due_date(self):
        if not self.engagement.start_date:
            return None
        return self.engagement.start_date + timedelta(days=self.due_offset_days)


class ChecklistItem(models.Model):
    """A to-do list on top of an Engagement, split into two separate
    checklists by `responsible`: the vendor's own tasks and the couple's
    tasks. Vendor-authored only — the vendor is the one running the job, so
    only they add items (for either checklist); the couple can just tick
    off what's assigned to them. A few system defaults (pay
    advance/balance, share requirements) are created on the couple's
    checklist alongside Milestones once a package is selected. `comment`
    lets the vendor leave a short note on a task — the closest thing to
    communication there is, since the two sides don't get a live chat."""

    RESPONSIBLE_COUPLE = "couple"
    RESPONSIBLE_VENDOR = "vendor"
    RESPONSIBLE_CHOICES = [
        (RESPONSIBLE_COUPLE, "Couple"),
        (RESPONSIBLE_VENDOR, "Vendor"),
    ]

    ADDED_BY_CHOICES = RESPONSIBLE_CHOICES + [("system", "System")]

    KIND_TASK = "task"
    KIND_PAYMENT_ADVANCE = "payment_advance"
    KIND_PAYMENT_BALANCE = "payment_balance"
    KIND_CHOICES = [
        (KIND_TASK, "Task"),
        (KIND_PAYMENT_ADVANCE, "Pay advance"),
        (KIND_PAYMENT_BALANCE, "Pay balance"),
    ]

    engagement = models.ForeignKey(Engagement, related_name="checklist_items", on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default=KIND_TASK)
    # Who is expected to complete/tick this item.
    responsible = models.CharField(max_length=10, choices=RESPONSIBLE_CHOICES)
    added_by = models.CharField(max_length=10, choices=ADDED_BY_CHOICES, default="system")
    # Only meaningful for kind=task — the two payment kinds mirror
    # engagement.advance_paid/balance_paid live instead of storing their own
    # flag, so there's never a second source of truth for "did they pay".
    is_done = models.BooleanField(default=False)
    done_at = models.DateTimeField(null=True, blank=True)
    comment = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.title} ({self.engagement_id})"


class ChecklistRequest(models.Model):
    """A one-way note the couple sends to the vendor — not a chat (there
    isn't one), and not a checklist item either, since only the vendor
    authors those. The couple types what they need, it lands in the
    vendor's dashboard, and the vendor decides whether to turn it into a
    real checklist task (`add-to-checklist`) or dismiss it."""

    STATUS_PENDING = "pending"
    STATUS_ACTIONED = "actioned"
    STATUS_DISMISSED = "dismissed"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_ACTIONED, "Actioned"),
        (STATUS_DISMISSED, "Dismissed"),
    ]

    engagement = models.ForeignKey(Engagement, related_name="requests", on_delete=models.CASCADE)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    resulting_item = models.ForeignKey(
        ChecklistItem, null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Request on engagement {self.engagement_id} ({self.status})"
