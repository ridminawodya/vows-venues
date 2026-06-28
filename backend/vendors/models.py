from django.db import models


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

    name = models.CharField(max_length=100)

    # Business ID
    business_id = models.CharField(
        max_length=50,
        blank=True,
        default=""
    )

    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES
    )

    contact = models.CharField(max_length=20)

    description = models.TextField()

    status = models.CharField(
        max_length=20,
        default="active"
    )

    verified = models.BooleanField(default=False)

    # ----------------------------
    # Bank Details
    # ----------------------------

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

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    image = models.URLField(
        blank=True,
        null=True
    )

    description = models.TextField()

    inclusions = models.TextField(
        blank=True
    )

    delivery_time = models.CharField(
        max_length=100,
        blank=True
    )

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

    is_blocked = models.BooleanField(default=True)

    booking_reason = models.TextField(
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

    image_url = models.URLField()

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.image_url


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