from django.db import models


class VendorCategory(models.Model):
    name = models.CharField(max_length=50, unique=True)   # Venue, Photography…
    icon = models.CharField(max_length=10, blank=True)    # emoji

    class Meta:
        db_table = "vendor_category"
        verbose_name_plural = "vendor categories"

    def __str__(self):
        return self.name


class Vendor(models.Model):
    category    = models.ForeignKey(VendorCategory, on_delete=models.PROTECT, related_name="vendors")
    name        = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    district    = models.CharField(max_length=100, blank=True)
    phone       = models.CharField(max_length=20, blank=True)
    email       = models.EmailField(blank=True)
    rating      = models.DecimalField(max_digits=3, decimal_places=1, default=0)
    is_active   = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "vendor"

    def __str__(self):
        return f"{self.name} ({self.category})"


class VendorPackage(models.Model):
    vendor      = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name="packages")
    name        = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    detail      = models.CharField(max_length=255, blank=True)  # "300 pax · 8 hrs · AC"
    price       = models.DecimalField(max_digits=12, decimal_places=2)
    pax_count   = models.PositiveIntegerField(null=True, blank=True)
    duration_hrs = models.PositiveIntegerField(null=True, blank=True)
    is_active   = models.BooleanField(default=True)

    class Meta:
        db_table = "vendor_package"

    def __str__(self):
        return f"{self.vendor.name} — {self.name} (LKR {self.price:,.0f})"


class VendorAvailability(models.Model):
    """Track which vendors are booked on which dates."""
    vendor      = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name="availability")
    date        = models.DateField()
    is_booked   = models.BooleanField(default=False)

    class Meta:
        db_table = "vendor_availability"
        unique_together = ("vendor", "date")

    def __str__(self):
        return f"{self.vendor.name} on {self.date} — {'booked' if self.is_booked else 'free'}"
