from django.conf import settings
from django.db import models
from django.core.validators import MinValueValidator


User = settings.AUTH_USER_MODEL


# ──────────────────────────────────────────────────────────────────────────
# Service catalog — NOT hardcoded on the frontend. Seeded by a data
# migration (0002_seed_categories.py) and editable from Django Admin.
# ──────────────────────────────────────────────────────────────────────────
class ServiceCategory(models.Model):
    key = models.SlugField(max_length=40, unique=True)   # e.g. "photography"
    label = models.CharField(max_length=80)               # e.g. "Photography"
    icon = models.CharField(max_length=10, default="💍")   # emoji shown as card icon
    description = models.CharField(max_length=255, blank=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "label"]
        verbose_name_plural = "Service categories"

    def __str__(self):
        return self.label


# ──────────────────────────────────────────────────────────────────────────
# Per-category preference field definitions — admin-editable replacement for
# the form fields/options that used to be hardcoded on the frontend (see
# ServicePreference below). Seeded from that old hardcoded data by
# 0014_seed_category_preference_fields.py.
# ──────────────────────────────────────────────────────────────────────────
class CategoryPreferenceField(models.Model):
    category = models.ForeignKey(ServiceCategory, related_name="preference_fields", on_delete=models.CASCADE)
    key = models.SlugField(max_length=40)          # e.g. "budget"
    label = models.CharField(max_length=80)         # e.g. "Budget range"
    options = models.JSONField(default=list)        # e.g. ["Under 500k", "500k–1M", ...]
    order = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ("category", "key")
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.category.label} — {self.label}"


# ──────────────────────────────────────────────────────────────────────────
# Couple — local mirror created once a wedding.CoupleProfile is confirmed
# (see wedding/views.py's ConfirmCoupleView). couple_profile links back to
# that real record so wedding-date/budget/district etc. are reachable from
# here instead of having to re-derive the pairing by (user_one, user_two).
# ──────────────────────────────────────────────────────────────────────────
class Couple(models.Model):
    user_one = models.ForeignKey(User, related_name="couple_as_one", on_delete=models.CASCADE)
    user_two = models.ForeignKey(User, related_name="couple_as_two", on_delete=models.CASCADE)
    couple_profile = models.OneToOneField(
        "wedding.CoupleProfile", related_name="service_mirror",
        on_delete=models.SET_NULL, null=True, blank=True,
    )
    matched_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ("user_one", "user_two")

    def __str__(self):
        return f"Couple #{self.pk}: {self.user_one} & {self.user_two}"

    def other_user(self, user):
        return self.user_two if user_id_matches(self.user_one, user) else self.user_one

    def has_user(self, user):
        return user.pk in (self.user_one_id, self.user_two_id)


def user_id_matches(user_field, user):
    return user_field.pk == user.pk


# ──────────────────────────────────────────────────────────────────────────
# Wedding requirement form submission
# ──────────────────────────────────────────────────────────────────────────
class WeddingServiceRequest(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending Review"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]
    STYLE_CHOICES = [
        ("Traditional", "Traditional"),
        ("Modern", "Modern"),
        ("Contemporary", "Contemporary"),
        ("Fusion", "Fusion"),
        ("Minimalist", "Minimalist"),
    ]
    MEAL_CHOICES = [
        ("Buffet", "Buffet"),
        ("Plated", "Plated Service"),
        ("Family Style", "Family Style"),
        ("Cocktail", "Cocktail Reception"),
        ("Vegetarian", "Vegetarian"),
    ]

    submitted_by = models.ForeignKey(User, related_name="wedding_requests", on_delete=models.CASCADE)
    couple = models.ForeignKey(Couple, related_name="wedding_requests", on_delete=models.SET_NULL, null=True, blank=True)

    full_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=30)
    wedding_date = models.DateField()
    location = models.CharField(max_length=150)
    guest_count = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    budget = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(1)])
    wedding_style = models.CharField(max_length=20, choices=STYLE_CHOICES, default="Traditional")
    meal_type = models.CharField(max_length=20, choices=MEAL_CHOICES, default="Buffet")
    notes = models.TextField(blank=True)

    services = models.ManyToManyField(ServiceCategory, related_name="requests", blank=True)

    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"WeddingServiceRequest #{self.pk} — {self.full_name}"


# ──────────────────────────────────────────────────────────────────────────
# Unlock state — Wedding Services stay locked until BOTH partners in the
# couple have consented (mirrors "mutual consent" used elsewhere in the app).
# A single seeker without a matched partner yet can submit the form, but
# cards stay locked until a Couple exists and both sides consent.
# ──────────────────────────────────────────────────────────────────────────
class ServiceUnlock(models.Model):
    couple = models.OneToOneField(Couple, related_name="service_unlock", on_delete=models.CASCADE)
    wedding_request = models.ForeignKey(
        WeddingServiceRequest, related_name="unlocks", on_delete=models.SET_NULL, null=True, blank=True
    )
    user_one_consent = models.BooleanField(default=False)
    user_two_consent = models.BooleanField(default=False)
    unlocked_at = models.DateTimeField(null=True, blank=True)

    @property
    def is_unlocked(self):
        return self.user_one_consent and self.user_two_consent

    def __str__(self):
        return f"ServiceUnlock for {self.couple}"


# ──────────────────────────────────────────────────────────────────────────
# Per-service preference matching — each partner picks their own choices
# (budget, style, district, ...) for a category; the frontend compares the
# two sides to decide locked/matched/conflict. Field/option definitions live
# in CategoryPreferenceField above; `choices` here stays a free-form
# key/value dict (keyed by CategoryPreferenceField.key) rather than a rigid
# schema, since a couple's saved values shouldn't break if an admin edits
# the field definitions later.
# ──────────────────────────────────────────────────────────────────────────
class ServicePreference(models.Model):
    couple = models.ForeignKey(Couple, related_name="service_preferences", on_delete=models.CASCADE)
    category = models.ForeignKey(ServiceCategory, related_name="preferences", on_delete=models.CASCADE)
    user = models.ForeignKey(User, related_name="service_preferences", on_delete=models.CASCADE)
    choices = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("couple", "category", "user")

    def __str__(self):
        return f"{self.user} / {self.category} preference"


# ──────────────────────────────────────────────────────────────────────────
# Chat — kept locked until the recipient accepts a chat request.
# ──────────────────────────────────────────────────────────────────────────
class ChatRequest(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("declined", "Declined"),
    ]
    from_user = models.ForeignKey(User, related_name="chat_requests_sent", on_delete=models.CASCADE)
    to_user = models.ForeignKey(User, related_name="chat_requests_received", on_delete=models.CASCADE)
    message = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    # Set once accepted, via the same messaging.Conversation get-or-create
    # helper profiles/views.py uses for matchmaking chat — so an "accepted"
    # request actually has a real thread to open, not just a status flip.
    conversation = models.ForeignKey(
        "messaging.Conversation", null=True, blank=True, on_delete=models.SET_NULL, related_name="chat_requests"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"ChatRequest {self.from_user} -> {self.to_user} ({self.status})"


# ──────────────────────────────────────────────────────────────────────────
# Family members — visible to the account owner only.
# ──────────────────────────────────────────────────────────────────────────
class FamilyMember(models.Model):
    owner = models.ForeignKey(User, related_name="family_members", on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    email = models.EmailField()
    relation = models.CharField(max_length=60, default="Parent")
    # Linked once the invited email matches (or later registers as) a real
    # account — lets that account log in and view the owner's wedding
    # dashboard read-only. Null until then.
    user = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name="family_member_links"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.relation}) for {self.owner}"


# ──────────────────────────────────────────────────────────────────────────
# Availability dates — dates the account owner is personally free/available
# for the wedding. Purely owner-scoped (like FamilyMember/BlockedProfile);
# not tied to Couple since a seeker may record these before being matched.
# ──────────────────────────────────────────────────────────────────────────
class AvailabilityDate(models.Model):
    owner = models.ForeignKey(User, related_name="availability_dates", on_delete=models.CASCADE)
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("owner", "date")
        ordering = ["date"]

    def __str__(self):
        return f"{self.owner} available on {self.date}"


# ──────────────────────────────────────────────────────────────────────────
# Wedding calendar events — shown on the "Wedding Calendar" page. Owner-
# scoped like AvailabilityDate (a solo wedding-only seeker can log events
# before being matched), but also couple-scoped once a couple exists so
# both partners see the same calendar, not just whoever created an event.
# WeddingServicesForm auto-creates/updates an event_type="wedding" row here
# whenever the requirement form is submitted (including during date-conflict
# resolution, which resubmits) — see WeddingEventListCreateView.perform_create
# for the upsert that keeps that from creating duplicates.
# ──────────────────────────────────────────────────────────────────────────
class WeddingEvent(models.Model):
    EVENT_TYPES = [
        ("wedding", "Wedding Day"),
        ("pre_shoot", "Pre-Shoot"),
        ("engagement", "Engagement"),
        ("registration", "Registration"),
        ("venue_booking", "Venue Booking"),
        ("dress_fitting", "Dress Fitting"),
        ("vendor_meeting", "Vendor Meeting"),
        ("custom", "Custom Event"),
    ]

    owner = models.ForeignKey(User, related_name="wedding_events", on_delete=models.CASCADE)
    couple = models.ForeignKey(
        Couple, related_name="wedding_events", on_delete=models.CASCADE, null=True, blank=True
    )
    title = models.CharField(max_length=150)
    description = models.CharField(max_length=255, blank=True, default="")
    event_date = models.DateField()
    event_type = models.CharField(max_length=20, choices=EVENT_TYPES, default="custom")
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["event_date"]

    def __str__(self):
        return f"{self.title} ({self.event_date})"


# ──────────────────────────────────────────────────────────────────────────
# Blocked profiles
# ──────────────────────────────────────────────────────────────────────────
class BlockedProfile(models.Model):
    owner = models.ForeignKey(User, related_name="blocked_profiles", on_delete=models.CASCADE)
    blocked_user = models.ForeignKey(User, related_name="blocked_by", on_delete=models.CASCADE)
    reason = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("owner", "blocked_user")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.owner} blocked {self.blocked_user}"


# ──────────────────────────────────────────────────────────────────────────
# Success-story testimonials — submitted by a confirmed couple, shown on
# the public homepage once a subadmin approves them (same
# pending/approved/rejected moderation pattern as KYC and reports).
# ──────────────────────────────────────────────────────────────────────────
class Testimonial(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    couple = models.ForeignKey(Couple, related_name="testimonials", on_delete=models.CASCADE)
    submitted_by = models.ForeignKey(User, related_name="testimonials", on_delete=models.CASCADE)
    rating = models.PositiveSmallIntegerField(default=5)
    review_text = models.TextField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    reviewed_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name="reviewed_testimonials"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Testimonial by {self.submitted_by} ({self.status})"
