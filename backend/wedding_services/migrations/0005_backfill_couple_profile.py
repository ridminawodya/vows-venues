from django.db import migrations


def backfill(apps, schema_editor):
    Couple = apps.get_model('wedding_services', 'Couple')
    CoupleProfile = apps.get_model('wedding', 'CoupleProfile')

    for couple in Couple.objects.filter(couple_profile__isnull=True):
        match = CoupleProfile.objects.filter(
            user_id=couple.user_one_id, partner_user_id=couple.user_two_id
        ).first() or CoupleProfile.objects.filter(
            user_id=couple.user_two_id, partner_user_id=couple.user_one_id
        ).first()
        if match:
            couple.couple_profile_id = match.id
            couple.save(update_fields=['couple_profile'])


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('wedding_services', '0004_chatrequest_conversation_couple_couple_profile'),
    ]

    operations = [
        migrations.RunPython(backfill, noop),
    ]
