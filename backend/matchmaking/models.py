import uuid
import random
import string
from django.db import models

def generate_seeker_code():
    # Helper to generate a unique random seeker code e.g. SEEKER-A9F8D3
    length = 6
    while True:
        code = 'SEEKER-' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))
        # We can't query SeekerProfile directly if the model isn't finished loading in all contexts,
        # but inside save() or as a callable default, this is safe.
        if not SeekerProfile.objects.filter(seeker_code=code).exists():
            return code

class SeekerProfile(models.Model):
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('Other', 'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seeker_code = models.CharField(max_length=20, unique=True, blank=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    date_of_birth = models.DateField()
    height = models.PositiveIntegerField(help_text="Height in cm")
    education = models.CharField(max_length=100)
    profession = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    religion = models.CharField(max_length=100)
    caste = models.CharField(max_length=100, default='N/A')
    bio = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.seeker_code:
            self.seeker_code = generate_seeker_code()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.seeker_code} ({self.gender})"

    @property
    def age(self):
        import datetime
        today = datetime.date.today()
        return today.year - self.date_of_birth.year - ((today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day))


class HardConstraints(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seeker = models.OneToOneField(SeekerProfile, on_delete=models.CASCADE, related_name='hard_constraints')
    min_age = models.PositiveIntegerField(null=True, blank=True)
    max_age = models.PositiveIntegerField(null=True, blank=True)
    religions = models.JSONField(default=list, blank=True, help_text="List of acceptable religions")
    castes = models.JSONField(default=list, blank=True, help_text="List of acceptable castes")
    locations = models.JSONField(default=list, blank=True, help_text="List of acceptable locations")
    min_height = models.PositiveIntegerField(null=True, blank=True, help_text="Min height in cm")
    max_height = models.PositiveIntegerField(null=True, blank=True, help_text="Max height in cm")

    def __str__(self):
        return f"Hard Constraints for {self.seeker.seeker_code}"


class SoftConstraints(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seeker = models.OneToOneField(SeekerProfile, on_delete=models.CASCADE, related_name='soft_constraints')
    
    preferred_religions = models.JSONField(default=list, blank=True)
    religion_weight = models.PositiveIntegerField(default=3, help_text="Weight from 1 (low) to 5 (high)")
    
    preferred_castes = models.JSONField(default=list, blank=True)
    caste_weight = models.PositiveIntegerField(default=3, help_text="Weight from 1 to 5")
    
    preferred_locations = models.JSONField(default=list, blank=True)
    location_weight = models.PositiveIntegerField(default=3, help_text="Weight from 1 to 5")
    
    preferred_educations = models.JSONField(default=list, blank=True)
    education_weight = models.PositiveIntegerField(default=3, help_text="Weight from 1 to 5")
    
    preferred_professions = models.JSONField(default=list, blank=True)
    profession_weight = models.PositiveIntegerField(default=3, help_text="Weight from 1 to 5")
    
    preferred_min_height = models.PositiveIntegerField(null=True, blank=True)
    preferred_max_height = models.PositiveIntegerField(null=True, blank=True)
    height_weight = models.PositiveIntegerField(default=3, help_text="Weight from 1 to 5")

    def __str__(self):
        return f"Soft Constraints for {self.seeker.seeker_code}"


class HoroscopeDetails(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seeker = models.OneToOneField(SeekerProfile, on_delete=models.CASCADE, related_name='horoscope_details')
    rasi = models.CharField(max_length=50, blank=True)
    nakshatra = models.CharField(max_length=50, blank=True)
    lagnam = models.CharField(max_length=50, blank=True)
    kuja_dosha = models.CharField(
        max_length=10, 
        choices=[('Yes', 'Yes'), ('No', 'No'), ('Maybe', 'Maybe')],
        default='No'
    )
    horoscope_chart_data = models.JSONField(null=True, blank=True)
    is_enabled = models.BooleanField(default=True, help_text="Toggle horoscope compatibility matching")

    def __str__(self):
        return f"Horoscope for {self.seeker.seeker_code}"


class MatchResult(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Accepted', 'Accepted'),
        ('Rejected', 'Rejected'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seeker_a = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name='matches_as_a')
    seeker_b = models.ForeignKey(SeekerProfile, on_delete=models.CASCADE, related_name='matches_as_b')
    score = models.DecimalField(max_digits=5, decimal_places=2, help_text="Compatibility score in %")
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='Pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('seeker_a', 'seeker_b')

    def __str__(self):
        return f"Match: {self.seeker_a.seeker_code} & {self.seeker_b.seeker_code} - {self.score}%"
