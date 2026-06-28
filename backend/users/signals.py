from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import User, UserProfile, FamilyDetails, ReligiousDetails, LifestyleDetails, PartnerPreferences


@receiver(post_save, sender=User)
def create_user_sub_models(sender, instance, created, **kwargs):
    """Auto-create all profile sub-models when a new User is created."""
    if created:
        UserProfile.objects.get_or_create(user=instance)
        FamilyDetails.objects.get_or_create(user=instance)
        ReligiousDetails.objects.get_or_create(user=instance)
        LifestyleDetails.objects.get_or_create(user=instance)
        PartnerPreferences.objects.get_or_create(user=instance)
