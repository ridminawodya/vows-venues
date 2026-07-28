from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator

class PersonalInfo(models.Model):
    GENDER_CHOICES = [('M', 'Male'), ('F', 'Female')]
    ROLE_CHOICES = [('G', 'Groom'), ('B', 'Bride')]

    # Core Identifiers
    email = models.EmailField(unique=True, db_index=True)
    preferred_name = models.CharField(max_length=255, blank=True)
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES, default='M')
    bride_or_groom = models.CharField(max_length=1, choices=ROLE_CHOICES, default='G')
    nic = models.CharField(max_length=20, blank=True)
    whatsapp = models.CharField(max_length=20, blank=True)
    
    # Advanced Astrology Geo-Temporal Fields (New additions)
    date_of_birth = models.CharField(max_length=50, blank=True)
    birth_time = models.CharField(max_length=50, blank=True)
    birth_datetime = models.DateTimeField(null=True, blank=True, help_text="Exact datetime for Swiss Ephemeris")
    birth_lat = models.FloatField(default=6.9271, help_text="Latitude (Default Colombo)")
    birth_lon = models.FloatField(default=79.8612, help_text="Longitude (Default Colombo)")
    birth_place = models.CharField(max_length=255, blank=True)
    
    # Demographics & Physical
    age = models.IntegerField(default=18, validators=[MinValueValidator(18), MaxValueValidator(100)])
    height = models.IntegerField(default=170, help_text="Height in cm")
    weight = models.IntegerField(default=60, help_text="Weight in kg")
    body_type = models.CharField(max_length=50, blank=True)
    skin_tone = models.CharField(max_length=50, blank=True)
    
    # Location
    address = models.TextField(blank=True)
    province = models.CharField(max_length=100, blank=True)
    district = models.CharField(max_length=100, blank=True)
    city = models.CharField(max_length=100, blank=True)

    # Professional & Economic
    occupation = models.CharField(max_length=255, blank=True)
    monthly_income = models.FloatField(default=0.0)
    family_income = models.FloatField(default=0.0)
    family_background = models.CharField(max_length=100, blank=True)

    # Arrays / Lists (Stored as JSON for cross-database compatibility)
    highest_qualifications = models.JSONField(default=list, blank=True)
    hobbies = models.JSONField(default=list, blank=True)

    # Cultural & Astrological
    religion = models.CharField(max_length=100, blank=True)
    caste = models.CharField(max_length=100, blank=True)
    nakatha = models.CharField(max_length=100, blank=True)
    horoscope_available = models.BooleanField(default=False)
    
    # Lifestyle (Used in scoring fallback)
    smoking = models.CharField(max_length=50, default='No')
    drinking = models.CharField(max_length=50, default='No')

    # Media
    profile_picture = models.ImageField(upload_to='profiles/', null=True, blank=True)
    horoscope_image = models.ImageField(upload_to='horoscopes/', null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.preferred_name} ({self.email})"


class PartnerPreference(models.Model):
    """
    Stores what a user is looking for. Linked 1-to-1 with PersonalInfo.
    """
    personal_info = models.OneToOneField(PersonalInfo, on_delete=models.CASCADE, related_name='preferences')
    
    # Ranges
    min_age = models.IntegerField(default=18)
    max_age = models.IntegerField(default=60)
    min_height = models.IntegerField(default=120)
    max_height = models.IntegerField(default=220)
    min_income = models.FloatField(default=0.0)

    # Multi-select preferences stored as JSON Arrays
    preferred_religions = models.JSONField(default=list, blank=True)
    preferred_districts = models.JSONField(default=list, blank=True)
    preferred_castes = models.JSONField(default=list, blank=True)
    preferred_educations = models.JSONField(default=list, blank=True)
    preferred_occupations = models.JSONField(default=list, blank=True)
    preferred_family_backgrounds = models.JSONField(default=list, blank=True)
    preferred_hobbies = models.JSONField(default=list, blank=True)

    # When True, a candidate outside preferred_religions / preferred_castes
    # is filtered out entirely rather than merely scored lower — lets
    # someone mark a category as non-negotiable instead of every soft
    # preference being an equally-weighted nice-to-have.
    religion_dealbreaker = models.BooleanField(default=False)
    caste_dealbreaker = models.BooleanField(default=False)

    # Lifestyle tolerances
    smoking_acceptable = models.JSONField(default=list, blank=True)
    drinking_acceptable = models.JSONField(default=list, blank=True)
    accepts_children = models.CharField(max_length=50, default="Doesn't Matter")
    horoscope_required = models.BooleanField(default=False)

    def __str__(self):
        return f"Preferences for {self.personal_info.email}"


class TrialInterest(models.Model):
    """
    Records when a user accepts/likes a profile. Used as +1 weights in Collaborative Filtering.
    """
    viewer = models.ForeignKey(PersonalInfo, related_name='interests_made', on_delete=models.CASCADE)
    candidate = models.ForeignKey(PersonalInfo, related_name='interests_received', on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('viewer', 'candidate')
        indexes = [
            models.Index(fields=['viewer', 'candidate']),
        ]

    def __str__(self):
        return f"{self.viewer.email} interested in {self.candidate.email}"


class TrialSkip(models.Model):
    """
    Records when a user skips a profile. Used as -1 weights in Collaborative Filtering
    and hard exclusions in the standard MatchFeed.
    """
    REASON_CHOICES = [
        ('religion', 'Religion'),
        ('caste', 'Caste'),
        ('location', 'Location'),
        ('family_background', 'Family Background'),
        ('occupation', 'Occupation'),
        ('other', 'Other'),
    ]

    viewer = models.ForeignKey(PersonalInfo, related_name='skips_made', on_delete=models.CASCADE)
    candidate = models.ForeignKey(PersonalInfo, related_name='skips_received', on_delete=models.CASCADE)
    
    reason = models.CharField(max_length=50, choices=REASON_CHOICES, default='other')
    reason_value = models.CharField(max_length=255, blank=True, help_text="The actual value they rejected (e.g. 'Buddhist' or user's custom reason)")
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('viewer', 'candidate')
        indexes = [
            models.Index(fields=['viewer', 'candidate']),
        ]

    def __str__(self):
        return f"{self.viewer.email} skipped {self.candidate.email}"