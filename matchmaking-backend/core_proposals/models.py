from django.db import models

class MatrimonialProfile(models.Model):
    full_name = models.CharField(max_length=200)
    age = models.IntegerField()
    age_range = models.CharField(max_length=100)
    province = models.CharField(max_length=100)
    education_level = models.CharField(max_length=200)
    profession = models.CharField(max_length=200)
    profession_category = models.CharField(max_length=200)
    height_range = models.CharField(max_length=100)
    family_values = models.CharField(max_length=100)
    education = models.CharField(max_length=200)
    district = models.CharField(max_length=100)
    religion = models.CharField(max_length=100)

    biography = models.TextField()
    family_background = models.TextField()
    lifestyle = models.TextField()
    expectations = models.TextField()

    # Dynamic Array Map Storage Handler
    interests = models.JSONField(default=list, blank=True)

    phone = models.CharField(max_length=20)
    email = models.EmailField(unique=True)

    compatibility = models.IntegerField(default=0)
    is_kyc_verified = models.BooleanField(default=False)
    
    # NEW: Multi-part database file field properties mapping
    profile_picture = models.ImageField(upload_to='profile_pictures/', blank=True, null=True)

    def __str__(self):
        return self.full_name