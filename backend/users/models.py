from django.db import models

class User(models.Model):
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20)
    role = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)
import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Custom user model. Uses email as the primary login identifier.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    email_verified = models.BooleanField(default=False)
    email_verification_token = models.CharField(max_length=64, blank=True)
    password_reset_token = models.CharField(max_length=64, blank=True)
    password_reset_token_expiry = models.DateTimeField(null=True, blank=True)
    is_admin_approved = models.BooleanField(default=False)
    is_banned = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    class Meta:
        db_table = 'platform_users'

    def __str__(self):
        return self.email


GENDER_CHOICES = [('Male', 'Male'), ('Female', 'Female'), ('Other', 'Other')]
RELIGION_CHOICES = [
    ('Buddhist', 'Buddhist'), ('Hindu', 'Hindu'), ('Catholic', 'Catholic'),
    ('Christian', 'Christian'), ('Islam', 'Islam'), ('Other', 'Other'),
]
EDUCATION_CHOICES = [
    ('Below O/L', 'Below O/L'), ('O/L', 'O/L'), ('A/L', 'A/L'),
    ('Diploma', 'Diploma'), ('Undergraduate', 'Undergraduate'),
    ('Bachelor\'s', 'Bachelor\'s'), ('Master\'s', 'Master\'s'), ('PhD', 'PhD'),
]
INCOME_CHOICES = [
    ('< 30k', '< 30,000 LKR'), ('30k-60k', '30,000–60,000 LKR'),
    ('60k-100k', '60,000–100,000 LKR'), ('100k-200k', '100,000–200,000 LKR'),
    ('200k+', '200,000+ LKR'),
]
FAMILY_TYPE_CHOICES = [('Nuclear', 'Nuclear'), ('Joint', 'Joint'), ('Extended', 'Extended')]
FAMILY_STATUS_CHOICES = [
    ('Middle Class', 'Middle Class'), ('Upper Middle Class', 'Upper Middle Class'),
    ('Affluent', 'Affluent'), ('Modest', 'Modest'),
]
DIET_CHOICES = [
    ('Vegetarian', 'Vegetarian'), ('Non-Vegetarian', 'Non-Vegetarian'),
    ('Vegan', 'Vegan'), ('Eggetarian', 'Eggetarian'),
]
KUJA_CHOICES = [('Yes', 'Yes'), ('No', 'No'), ('Maybe', 'Maybe')]
MIGRATION_CHOICES = [
    ('Sri Lanka Only', 'Sri Lanka Only'), ('Open to Migration', 'Open to Migration'),
    ('Prefer Migration', 'Prefer Migration'), ('Already Abroad', 'Already Abroad'),
]
PROVINCE_CHOICES = [
    ('Western', 'Western'), ('Central', 'Central'), ('Southern', 'Southern'),
    ('Northern', 'Northern'), ('Eastern', 'Eastern'), ('North Western', 'North Western'),
    ('North Central', 'North Central'), ('Uva', 'Uva'), ('Sabaragamuwa', 'Sabaragamuwa'),
]


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    # Personal
    first_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100, blank=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True, help_text='Height in cm')
    bio = models.TextField(blank=True)
    # Location
    district = models.CharField(max_length=100, blank=True)
    province = models.CharField(max_length=50, choices=PROVINCE_CHOICES, blank=True)
    # Religion / Culture
    religion = models.CharField(max_length=50, choices=RELIGION_CHOICES, blank=True)
    caste = models.CharField(max_length=100, blank=True)
    denomination = models.CharField(max_length=100, blank=True)
    # Career
    education = models.CharField(max_length=50, choices=EDUCATION_CHOICES, blank=True)
    profession = models.CharField(max_length=100, blank=True)
    employer = models.CharField(max_length=100, blank=True)
    income_range = models.CharField(max_length=20, choices=INCOME_CHOICES, blank=True)
    # Preferences
    migration_intent = models.CharField(max_length=30, choices=MIGRATION_CHOICES, blank=True)
    personality_tags = models.JSONField(default=list, blank=True)
    profile_visibility = models.CharField(
        max_length=20, default='all',
        choices=[('all', 'All Members'), ('approved', 'Approved Only'), ('private', 'Private')]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def age(self):
        if not self.date_of_birth:
            return None
        import datetime
        today = datetime.date.today()
        return (today.year - self.date_of_birth.year
                - ((today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)))

    @property
    def completion_percent(self):
        fields = [
            self.first_name, self.gender, self.date_of_birth, self.height,
            self.district, self.religion, self.education, self.profession,
            self.income_range, self.bio,
        ]
        filled = sum(1 for f in fields if f)
        return int((filled / len(fields)) * 100)

    def __str__(self):
        return f"Profile: {self.user.email}"


class FamilyDetails(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='family_details')
    family_type = models.CharField(max_length=20, choices=FAMILY_TYPE_CHOICES, blank=True)
    family_status = models.CharField(max_length=30, choices=FAMILY_STATUS_CHOICES, blank=True)
    father_occupation = models.CharField(max_length=100, blank=True)
    mother_occupation = models.CharField(max_length=100, blank=True)
    siblings_count = models.PositiveSmallIntegerField(null=True, blank=True)
    family_values = models.CharField(
        max_length=20, default='Traditional',
        choices=[('Traditional', 'Traditional'), ('Moderate', 'Moderate'), ('Liberal', 'Liberal')]
    )
    about_family = models.TextField(blank=True)

    def __str__(self):
        return f"Family: {self.user.email}"


class ReligiousDetails(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='religious_details')
    nakshatra = models.CharField(max_length=60, blank=True)
    rasi = models.CharField(max_length=60, blank=True)
    lagnam = models.CharField(max_length=60, blank=True)
    kuja_dosha = models.CharField(max_length=10, choices=KUJA_CHOICES, default='No')
    horoscope_chart_data = models.JSONField(null=True, blank=True)
    horoscope_matching_enabled = models.BooleanField(default=True)

    def __str__(self):
        return f"Religious: {self.user.email}"


class LifestyleDetails(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='lifestyle_details')
    hobbies = models.JSONField(default=list, blank=True)
    diet = models.CharField(max_length=30, choices=DIET_CHOICES, blank=True)
    smoking = models.CharField(
        max_length=20, blank=True,
        choices=[('Never', 'Never'), ('Occasionally', 'Occasionally'), ('Regularly', 'Regularly')]
    )
    drinking = models.CharField(
        max_length=20, blank=True,
        choices=[('Never', 'Never'), ('Occasionally', 'Occasionally'), ('Socially', 'Socially')]
    )
    exercise_freq = models.CharField(
        max_length=20, blank=True,
        choices=[('Daily', 'Daily'), ('Weekly', 'Weekly'), ('Rarely', 'Rarely'), ('Never', 'Never')]
    )
    travel_freq = models.CharField(
        max_length=20, blank=True,
        choices=[('Frequently', 'Frequently'), ('Sometimes', 'Sometimes'), ('Rarely', 'Rarely')]
    )
    pets = models.BooleanField(null=True, blank=True)

    def __str__(self):
        return f"Lifestyle: {self.user.email}"


class PartnerPreferences(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='partner_preferences')
    min_age = models.PositiveSmallIntegerField(null=True, blank=True)
    max_age = models.PositiveSmallIntegerField(null=True, blank=True)
    min_height = models.PositiveSmallIntegerField(null=True, blank=True)
    max_height = models.PositiveSmallIntegerField(null=True, blank=True)
    preferred_religions = models.JSONField(default=list, blank=True)
    preferred_castes = models.JSONField(default=list, blank=True)
    preferred_districts = models.JSONField(default=list, blank=True)
    preferred_education = models.CharField(max_length=50, blank=True)
    preferred_income = models.CharField(max_length=20, blank=True)
    preferred_diet = models.JSONField(default=list, blank=True)
    migration_preference = models.CharField(max_length=30, blank=True)
    # Importance weights (1-5 scale per dimension, user-editable)
    religion_importance = models.PositiveSmallIntegerField(default=3)
    caste_importance = models.PositiveSmallIntegerField(default=3)
    education_importance = models.PositiveSmallIntegerField(default=3)
    location_importance = models.PositiveSmallIntegerField(default=3)
    age_importance = models.PositiveSmallIntegerField(default=3)
    height_importance = models.PositiveSmallIntegerField(default=2)
    lifestyle_importance = models.PositiveSmallIntegerField(default=3)
    career_importance = models.PositiveSmallIntegerField(default=3)
    family_importance = models.PositiveSmallIntegerField(default=3)

    def __str__(self):
        return f"Preferences: {self.user.email}"


class UserPhoto(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='photos')
    image = models.ImageField(upload_to='profile_photos/')
    is_primary = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', '-uploaded_at']

    def save(self, *args, **kwargs):
        # Ensure only one primary photo per user
        if self.is_primary:
            UserPhoto.objects.filter(user=self.user, is_primary=True).exclude(pk=self.pk).update(is_primary=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Photo for {self.user.email}"


class Interaction(models.Model):
    """Tracks likes and shortlists between users."""
    INTERACTION_TYPE = [
        ('like', 'Like'),
        ('shortlist', 'Shortlist'),
        ('view', 'Profile View'),
    ]
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_interactions')
    receiver = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_interactions')
    interaction_type = models.CharField(max_length=15, choices=INTERACTION_TYPE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('sender', 'receiver', 'interaction_type')

    def __str__(self):
        return f"{self.sender.email} → {self.receiver.email} ({self.interaction_type})"
