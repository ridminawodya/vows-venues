from django.conf import settings
from django.db import models


# ----------------------------
# Vendor Category
# ----------------------------
# Admin-managed replacement for the old hardcoded ServiceAgent.CATEGORY_CHOICES
# list below. ServiceAgent.category / ServicePackage.category stay as free-text
# CharFields (no FK) so existing vendor/package rows are never touched — this
# table is only the source of truth for what's offered as a choice going forward.

class VendorCategory(models.Model):

    name = models.CharField(max_length=100, unique=True)

    slug = models.SlugField(max_length=100, unique=True)

    icon = models.CharField(max_length=10, blank=True, default="")

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


# ----------------------------
# Service Agent
# ----------------------------

class ServiceAgent(models.Model):

    CATEGORY_CHOICES = [
        ("Photography", "Photography"),
        ("Catering", "Catering"),
        ("Decoration", "Decoration"),
        ("Music", "Music"),
        ("Makeup", "Makeup"),
        ("Venue", "Venue"),
        ("Transport", "Transport"),
        ("Cake", "Cake"),
        ("Dress", "Dress"),
        ("Jewellery", "Jewellery"),
        ("Planning", "Planning"),
    ]

    # Links this business record to the login account created at
    # /auth/register/ (role='agent'). One user = one vendor business.
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="service_agent",
        null=True,   # nullable so this migration applies cleanly against existing rows
        blank=True,
    )

    name = models.CharField(max_length=100)

    business_id = models.CharField(
        max_length=50,
        blank=True,
        default=""
    )

    category = models.CharField(
        max_length=500,
        blank = True,
        default = ""
    )

    contact = models.CharField(max_length=20)

    description = models.TextField()

    status = models.CharField(
        max_length=20,
        default="active"
    )

    verified = models.BooleanField(
        default=False
    )

    bank_name = models.CharField(
        max_length=100,
        blank=True,
        default=""
    )

    account_name = models.CharField(
        max_length=150,
        blank=True,
        default=""
    )

    account_number = models.CharField(
        max_length=30,
        blank=True,
        default=""
    )

    branch_name = models.CharField(
        max_length=100,
        blank=True,
        default=""
    )

    def __str__(self):
        return self.name


# ----------------------------
# Service Package
# ----------------------------

class ServicePackage(models.Model):
    
    agent = models.ForeignKey(
        ServiceAgent,
        on_delete=models.CASCADE,
        related_name="packages"
    )

    name = models.CharField(max_length=200)

    category = models.CharField(
        max_length=500,
        blank=True,
        default=""
    )

    category_details = models.TextField(
        blank=True,
        default=""
    )

    # Structured mirror of category_details, keyed the same way couples'
    # saved preferences are (wedding_services.ServicePreference.choices):
    # {"<ServiceCategory.key>": {"<CategoryPreferenceField.key>": "<value>"}}
    # e.g. {"venue": {"district": "Colombo", "rating": "4 Star"}}. Lets
    # matching filter on real values instead of substring-searching
    # category_details/description/inclusions text.
    attributes = models.JSONField(default=dict, blank=True)

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    image = models.TextField(
    blank=True,
    default=""
    )

    description = models.TextField()

    inclusions = models.TextField(
        blank=True
    )

    delivery_time = models.CharField(
        max_length=100,
        blank=True
    )

    STATUS_CHOICES = (
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="approved"
    )

    # Set by an admin when rejecting a package (see accounts app's admin
    # package-review UI) so the vendor sees why.
    rejection_reason = models.TextField(blank=True, default="")

    # Vendor-controlled visibility toggle. Packages that already have
    # ProposalItem/Engagement history can't be hard-deleted (ProposalItem.package
    # is on_delete=PROTECT) — this lets the vendor hide them from the
    # marketplace instead, while keeping the row intact for that history.
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.name


# ----------------------------
# Availability
# ----------------------------

class Availability(models.Model):

    agent = models.ForeignKey(
        ServiceAgent,
        on_delete=models.CASCADE
    )

    date = models.DateField()

    is_blocked = models.BooleanField(
        default=True
    )

    booking_reason = models.TextField(
        blank=True,
        default=""
    )

    # JSON-encoded list of {id, reason} bookings for this date — the
    # source of truth for the vendor dashboard's cart. `booking_reason`
    # (a "; "-joined string) is kept in sync alongside it only as a
    # human-readable fallback/legacy display value; it isn't safe to
    # split back into individual bookings if a reason itself contains
    # a semicolon.
    bookings_json = models.TextField(
        blank=True,
        default=""
    )

    cancel_reason = models.TextField(
        blank=True,
        default=""
    )

    def __str__(self):
        return str(self.date)


# ----------------------------
# Portfolio Images
# ----------------------------

class PortfolioImage(models.Model):
    
    agent = models.ForeignKey(
        ServiceAgent,
        on_delete=models.CASCADE,
        related_name="portfolio_images"
    )

    image_url = models.TextField(
        blank=True,
        default=""
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"Portfolio Image {self.id}"


# ----------------------------
# Reviews
# ----------------------------

class Review(models.Model):

    RATING_CHOICES = [
        (1, "1 Star"),
        (2, "2 Stars"),
        (3, "3 Stars"),
        (4, "4 Stars"),
        (5, "5 Stars"),
    ]

    agent = models.ForeignKey(
        ServiceAgent,
        on_delete=models.CASCADE,
        related_name="reviews"
    )

    # Ties a review to the real completed booking it came from, instead of
    # trusting the free-text customer_name below.
    engagement = models.OneToOneField(
        "engagements.Engagement",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="review",
    )

    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviews_written",
    )

    package = models.ForeignKey(
        "ServicePackage",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviews",
    )

    customer_name = models.CharField(
        max_length=100
    )

    rating = models.IntegerField(
        choices=RATING_CHOICES
    )

    comment = models.TextField()

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.customer_name} - {self.rating}"


# ----------------------------
# Notifications
# ----------------------------

class Notification(models.Model):

    vendor = models.ForeignKey(
        ServiceAgent,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    title = models.CharField(
        max_length=200
    )

    message = models.TextField()

    is_read = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.title