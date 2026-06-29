from django.db import models

class MatrimonialProfile(models.Model):
    full_name = models.CharField(max_length=255)
    age = models.IntegerField()
    age_range = models.CharField(max_length=50)
    province = models.CharField(max_length=100)
    education_level = models.CharField(max_length=100)
    profession = models.CharField(max_length=255)
    profession_category = models.CharField(max_length=255)
    height_range = models.CharField(max_length=50)
    family_values = models.CharField(max_length=255)
    education = models.TextField()
    district = models.CharField(max_length=100)
    religion = models.CharField(max_length=100)
    interests = models.JSONField(default=list, blank=True) # blank=True එකතු කර ඇත
    compatibility = models.IntegerField(default=50)
    is_kyc_verified = models.BooleanField(default=False)
    biography = models.TextField(blank=True, null=True)
    family_background = models.TextField(blank=True, null=True)
    lifestyle = models.TextField(blank=True, null=True)
    expectations = models.TextField(blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    avatar = models.CharField(max_length=255, default="/avatars/default.jpg")

    def __str__(self):
        return self.full_name