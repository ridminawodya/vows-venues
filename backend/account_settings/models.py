from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

User = settings.AUTH_USER_MODEL


# ──────────────────────────────────────────────────────────────────────────
# App Preferences — language, theme, notifications, and profile visibility.
# Theme is applied live within the Settings section itself (a CSS-variable
# scope swap — see frontend SettingsThemeContext); a full app-wide dark mode
# redesign is still out of scope, but the Settings pages genuinely re-skin.
# ──────────────────────────────────────────────────────────────────────────
class AccountPreference(models.Model):
    LANGUAGE_CHOICES = [
        ("en", "English"),
        ("si", "Sinhala"),
        ("ta", "Tamil"),
    ]
    THEME_CHOICES = [
        ("light", "Light"),
        ("dark", "Dark"),
    ]
    VISIBILITY_CHOICES = [
        ("public", "Public — visible to everyone"),
        ("matches_only", "Matches only"),
        ("hidden", "Hidden — not shown in search"),
    ]

    user = models.OneToOneField(User, related_name="account_preference", on_delete=models.CASCADE)
    language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default="en")
    theme = models.CharField(max_length=10, choices=THEME_CHOICES, default="light")
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=True)
    profile_visibility = models.CharField(max_length=20, choices=VISIBILITY_CHOICES, default="public")
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Preferences for {self.user}"


# ──────────────────────────────────────────────────────────────────────────
# Match Preferences ("Filter Settings") — basic matchmaking criteria the
# seeker can tune from Settings without editing their public profile.
# Deliberately a small standalone model rather than reusing
# profiles.HardConstraint (that model backs the full matching-algorithm
# constraint editor with multi-value hard/soft/optional modes — out of
# scope here; this is just the lightweight "quick filters" a settings page
# needs).
# ──────────────────────────────────────────────────────────────────────────
class MatchFilterPreference(models.Model):
    user = models.OneToOneField(User, related_name="match_filter_preference", on_delete=models.CASCADE)
    min_age = models.PositiveSmallIntegerField(default=18)
    max_age = models.PositiveSmallIntegerField(default=45)
    preferred_district = models.CharField(max_length=50, blank=True)
    preferred_religion = models.CharField(max_length=50, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Match filters for {self.user}"


# ──────────────────────────────────────────────────────────────────────────
# Saved payment methods — masked/display-only records (brand + last 4 +
# expiry). No real card numbers are ever stored; this is not wired to any
# payment gateway and never charges anything.
# ──────────────────────────────────────────────────────────────────────────
class SavedPaymentMethod(models.Model):
    BRAND_CHOICES = [
        ("visa", "Visa"),
        ("mastercard", "Mastercard"),
        ("amex", "American Express"),
        ("other", "Other"),
    ]

    user = models.ForeignKey(User, related_name="saved_payment_methods", on_delete=models.CASCADE)
    brand = models.CharField(max_length=20, choices=BRAND_CHOICES, default="visa")
    last4 = models.CharField(max_length=4, validators=[RegexValidator(r"^\d{4}$", "Enter exactly 4 digits.")])
    exp_month = models.PositiveSmallIntegerField()
    exp_year = models.PositiveSmallIntegerField()
    cardholder_name = models.CharField(max_length=120, blank=True)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_default", "-created_at"]

    def __str__(self):
        return f"{self.get_brand_display()} •••• {self.last4} ({self.user})"


# ──────────────────────────────────────────────────────────────────────────
# Help Center / FAQ — admin-managed content, read-only to users.
# ──────────────────────────────────────────────────────────────────────────
class FAQItem(models.Model):
    question = models.CharField(max_length=255)
    answer = models.TextField()
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "FAQ item"

    def __str__(self):
        return self.question


# ──────────────────────────────────────────────────────────────────────────
# Contact Us submissions.
# ──────────────────────────────────────────────────────────────────────────
class SupportTicket(models.Model):
    STATUS_CHOICES = [
        ("open", "Open"),
        ("in_progress", "In Progress"),
        ("resolved", "Resolved"),
    ]

    user = models.ForeignKey(User, related_name="support_tickets", on_delete=models.CASCADE)
    subject = models.CharField(max_length=150)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.subject} ({self.user})"


# ──────────────────────────────────────────────────────────────────────────
# Legal Documents — Terms & Conditions / Privacy Policy, admin-editable.
# ──────────────────────────────────────────────────────────────────────────
class LegalDocument(models.Model):
    DOC_CHOICES = [
        ("terms", "Terms & Conditions"),
        ("privacy", "Privacy Policy"),
    ]

    doc_type = models.CharField(max_length=20, choices=DOC_CHOICES, unique=True)
    title = models.CharField(max_length=150)
    content = models.TextField()
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["doc_type"]

    def __str__(self):
        return self.title
