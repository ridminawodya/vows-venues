from django.db import migrations


def backfill(apps, schema_editor):
    """Create a wedding_services.Couple mirror for any confirmed
    wedding.CoupleProfile that doesn't have one yet. Normally
    ConfirmCoupleView creates this mirror at confirm time, but couples
    confirmed before that sync existed (or confirmed some other way) were
    left without one, permanently blocking their Wedding Services unlock."""
    Couple = apps.get_model('wedding_services', 'Couple')
    CoupleProfile = apps.get_model('wedding', 'CoupleProfile')

    for cp in CoupleProfile.objects.filter(status='confirmed'):
        exists = Couple.objects.filter(user_one_id=cp.user_id, user_two_id=cp.partner_user_id).exists() or \
                 Couple.objects.filter(user_one_id=cp.partner_user_id, user_two_id=cp.user_id).exists()
        if not exists:
            Couple.objects.create(
                user_one_id=cp.user_id, user_two_id=cp.partner_user_id, couple_profile=cp,
            )


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('wedding_services', '0008_availabilitydate'),
        ('wedding', '0005_customerrequirement_user_vendorpackage_agent'),
    ]

    operations = [
        migrations.RunPython(backfill, noop),
    ]
