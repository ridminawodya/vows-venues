from django.db import migrations


def backfill(apps, schema_editor):
    Profile = apps.get_model('profiles', 'Profile')
    PersonalInfo = apps.get_model('matchmaking', 'PersonalInfo')

    trial_by_user = {
        pi.user_id: pi.id
        for pi in PersonalInfo.objects.filter(user_id__isnull=False)
    }
    for profile in Profile.objects.filter(source_personal_info__isnull=True):
        trial_id = trial_by_user.get(profile.user_id)
        if trial_id:
            profile.source_personal_info_id = trial_id
            profile.save(update_fields=['source_personal_info'])


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('profiles', '0007_profile_source_personal_info'),
        ('matchmaking', '0004_trialskip'),
    ]

    operations = [
        migrations.RunPython(backfill, noop),
    ]
