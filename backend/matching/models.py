"""
Matching engine models.
These store the survey responses (from Google Forms) and run the matching algorithm
to pair couples with suitable vendors / packages.
"""
from django.db import models


class CouplePreference(models.Model):
    """
    Stores a couple's weighted soft preferences (0.0–1.0).
    Seeded from Google Forms CSV; updated via the UI.
    """
    couple          = models.OneToOneField("accounts.CoupleProfile", on_delete=models.CASCADE, related_name="preferences")

    # Hard constraints (boolean filters)
    req_religion    = models.CharField(max_length=50, blank=True)   # Buddhism, Hinduism…
    req_caste       = models.CharField(max_length=50, blank=True)
    req_age_min     = models.PositiveIntegerField(null=True, blank=True)
    req_age_max     = models.PositiveIntegerField(null=True, blank=True)
    req_district    = models.CharField(max_length=100, blank=True)  # Colombo, Kandy…

    # Soft preference weights (0–1, user sets importance)
    w_venue_capacity  = models.FloatField(default=0.5)
    w_photography     = models.FloatField(default=0.5)
    w_catering_style  = models.FloatField(default=0.5)
    w_music_type      = models.FloatField(default=0.5)
    w_decor_style     = models.FloatField(default=0.5)
    w_budget_strict   = models.FloatField(default=0.7)

    # Lifestyle / personality flags (from survey)
    prefers_outdoor       = models.BooleanField(default=False)
    prefers_traditional   = models.BooleanField(default=True)
    prefers_vegetarian    = models.BooleanField(default=False)
    prefers_live_music    = models.BooleanField(default=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "couple_preference"

    def __str__(self):
        return f"Preferences for {self.couple}"


class VendorScore(models.Model):
    """
    Cached match score between a couple and a vendor package.
    Recalculated async via Celery when preferences change.
    """
    couple      = models.ForeignKey("accounts.CoupleProfile", on_delete=models.CASCADE, related_name="vendor_scores")
    package     = models.ForeignKey("vendors.VendorPackage", on_delete=models.CASCADE, related_name="scores")

    hard_pass   = models.BooleanField(default=True)    # False = eliminate
    soft_score  = models.FloatField(default=0.0)       # 0–1 weighted similarity
    final_score = models.FloatField(default=0.0)       # weighted aggregate

    score_breakdown = models.JSONField(default=dict)    # {"venue": 0.8, "budget": 0.9, …}
    computed_at     = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "vendor_score"
        unique_together = ("couple", "package")
        ordering = ["-final_score"]

    def __str__(self):
        return f"{self.couple} × {self.package} → {self.final_score:.2f}"


class FormResponse(models.Model):
    """
    Raw Google Form response row — imported via management command.
    One row = one survey submission (could be couple or individual).
    """
    response_id    = models.CharField(max_length=50, unique=True)
    submitted_at   = models.DateTimeField()
    raw_data       = models.JSONField()               # full row as JSON
    processed      = models.BooleanField(default=False)
    couple_profile = models.ForeignKey(
        "accounts.CoupleProfile", on_delete=models.SET_NULL,
        null=True, blank=True, related_name="form_responses"
    )
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "form_response"

    def __str__(self):
        return f"FormResponse {self.response_id} ({'done' if self.processed else 'pending'})"
