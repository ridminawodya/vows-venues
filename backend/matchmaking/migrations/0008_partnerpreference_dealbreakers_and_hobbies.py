from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('matchmaking', '0007_alter_personalinfo_created_at_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='partnerpreference',
            name='preferred_hobbies',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name='partnerpreference',
            name='religion_dealbreaker',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='partnerpreference',
            name='caste_dealbreaker',
            field=models.BooleanField(default=False),
        ),
    ]
