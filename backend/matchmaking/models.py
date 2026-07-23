from django.db import models
from django.conf import settings
from django.contrib.postgres.fields import ArrayField

# ==========================================
# STANDALONE ANONYMOUS MATCHMAKING MODELS
# ==========================================

class PersonalInfo(models.Model):
    GENDER_CHOICES = [('M', 'Male'), ('F', 'Female')]
    BRIDE_GROOM_CHOICES = [('B', 'Bride'), ('G', 'Groom')]
    LIFESTYLE_HABIT = [('Yes', 'Yes'), ('No', 'No'), ('Occasional', 'Occasional')]
    FAMILY_BACKGROUND_CHOICES = [('Conservative', 'Conservative'), ('Moderate', 'Moderate'), ('Liberal', 'Liberal')]
    FAMILY_TYPE_CHOICES = [('Nuclear', 'Nuclear'), ('Extended', 'Extended')]

    # Optional loose binding to auth profile to allow registration without strict authentication blocks
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='personal_infos'
    )
    
    # Core Identification
    email = models.EmailField(max_length=255, blank=True, null=True)
    preferred_name = models.CharField(max_length=100, blank=True, null=True)
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    bride_or_groom = models.CharField(max_length=1, choices=BRIDE_GROOM_CHOICES)
    date_of_birth = models.DateField()
    age = models.PositiveIntegerField()
    nic = models.CharField(max_length=20, unique=True)
    whatsapp = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField()
    province = models.CharField(max_length=100)
    district = models.CharField(max_length=100)
    city = models.CharField(max_length=100)

    # Physical Details
    height = models.PositiveIntegerField(help_text="Height in cm", default=160)
    weight = models.PositiveIntegerField(help_text="Weight in kg", default=60)
    body_type = models.CharField(max_length=100, blank=True, null=True)
    skin_tone = models.CharField(max_length=100, blank=True, null=True)

    # Education Tracking (UPGRADED to handle arrays from dropdown tags)
    highest_qualifications = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    university = models.CharField(max_length=255, blank=True, null=True)
    degree = models.CharField(max_length=255, blank=True, null=True)

    # Career
    occupation = models.CharField(max_length=255, blank=True, null=True)
    company = models.CharField(max_length=255, blank=True, null=True)
    monthly_income = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)

    # Religion & Astrology
    religion = models.CharField(max_length=100)
    caste = models.CharField(max_length=100)
    horoscope_available = models.BooleanField(default=False)
    birth_time = models.CharField(max_length=50, blank=True, null=True)
    birth_place = models.CharField(max_length=255, blank=True, null=True)
    nakatha = models.CharField(max_length=255, blank=True, null=True)
    
    # UPGRADED: File storage configurations to process raw uploaded media assets instead of basic URLs
    profile_picture = models.ImageField(upload_to='matchmaking/profiles/', blank=True, null=True)
    horoscope_image = models.ImageField(upload_to='matchmaking/horoscopes/', blank=True, null=True)

    # Lifestyle
    smoking = models.CharField(max_length=20, choices=LIFESTYLE_HABIT, default='No')
    drinking = models.CharField(max_length=20, choices=LIFESTYLE_HABIT, default='No')
    food_preference = models.CharField(max_length=100, default='Vegetarian')
    hobbies = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    languages = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    personality = models.CharField(max_length=255, blank=True, null=True)

    # Family Status
    fathers_occupation = models.CharField(max_length=255, blank=True, null=True)
    mothers_occupation = models.CharField(max_length=255, blank=True, null=True)
    family_type = models.CharField(max_length=20, choices=FAMILY_TYPE_CHOICES, default='Nuclear')
    family_background = models.CharField(max_length=20, choices=FAMILY_BACKGROUND_CHOICES, default='Moderate')
    number_of_siblings = models.PositiveIntegerField(default=0)
    family_income = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    properties = models.TextField(blank=True, null=True)
    completion_percentage = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"PersonalInfo Matrix ({self.email})"


class PartnerPreference(models.Model):
    personal_info = models.OneToOneField(
        PersonalInfo,
        on_delete=models.CASCADE,
        related_name='preferences',
        null=True,
        blank=True
    )
    
    # Age & Height Boundary Metrics
    min_age = models.PositiveIntegerField(default=18)
    max_age = models.PositiveIntegerField(default=60)
    min_height = models.PositiveIntegerField(default=120, help_text="in cm")
    max_height = models.PositiveIntegerField(default=220, help_text="in cm")
    min_income = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    max_income = models.DecimalField(max_digits=12, decimal_places=2, default=99999999.0)
    
    # Array fields capturing multiselect frontend responses
    preferred_religions = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    preferred_castes = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    preferred_provinces = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    preferred_districts = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    preferred_educations = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    preferred_occupations = ArrayField(models.CharField(max_length=100), blank=True, default=list)
    preferred_family_backgrounds = ArrayField(models.CharField(max_length=100), blank=True, default=list)

    # Habit Constraints
    smoking_acceptable = ArrayField(models.CharField(max_length=50), blank=True, default=list)
    drinking_acceptable = ArrayField(models.CharField(max_length=50), blank=True, default=list)
    accepts_children = models.CharField(max_length=50, default="Doesn't Matter")
    horoscope_required = models.BooleanField(default=False)

    def __str__(self):
        return f"Preferences Matrix Linked Profile ID: {self.personal_info_id}"
    

class TrialInterest(models.Model):
    """
    Records an anonymous trial user clicking 'I'm Interested' on another
    trial candidate, BEFORE either side has necessarily registered.
    Resolved into a real profiles.MatchInterest later — either
    immediately (if the candidate already has an account) or
    retroactively, whenever the candidate eventually registers and
    claims their trial (see accounts/trial_claim_patch.py's updated
    trial_claim_confirm).
    """
    viewer = models.ForeignKey(
        'matchmaking.PersonalInfo', related_name='interests_sent', on_delete=models.CASCADE
    )
    candidate = models.ForeignKey(
        'matchmaking.PersonalInfo', related_name='interests_received', on_delete=models.CASCADE
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'matchmaking_trial_interest'
        unique_together = ('viewer', 'candidate')


class TrialSkip(models.Model):
    """Records an anonymous trial user clicking 'Not Interested' on a
    candidate, so the feed never shows that pairing again and instead
    advances to the next most-compatible candidate.

    `reason` + `reason_value` capture WHY, so the feed can also steer away
    from future candidates sharing the same disliked attribute (see
    MatchFeedAndAdvancedFilterView.get_queryset), not just re-hide this one
    exact candidate."""
    REASON_CHOICES = [
        ('religion', 'Religion'),
        ('caste', 'Caste'),
        ('location', 'Location'),
        ('age', 'Age'),
        ('height', 'Height'),
        ('family_background', 'Family Background'),
        ('occupation', 'Occupation'),
        ('other', 'Other'),
    ]

    viewer = models.ForeignKey(
        'matchmaking.PersonalInfo', related_name='skips_sent', on_delete=models.CASCADE
    )
    candidate = models.ForeignKey(
        'matchmaking.PersonalInfo', related_name='skips_received', on_delete=models.CASCADE
    )
    reason = models.CharField(max_length=30, choices=REASON_CHOICES, blank=True, default='')
    # The candidate's own attribute value at the time of the skip (e.g. their
    # religion) — the concrete thing to steer future matches away from.
    reason_value = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'matchmaking_trial_skip'
        unique_together = ('viewer', 'candidate')

    def __str__(self):
        return f"{self.viewer_id} -> {self.candidate_id}"