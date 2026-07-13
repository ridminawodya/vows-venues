from django.db import migrations, models
import django.db.models.deletion
import django.contrib.postgres.fields

class Migration(migrations.Migration):
    dependencies = [
        # If there is a 0001_initial.py in this folder, keep this line. 
        # If the folder was empty, change this to: dependencies = []
        ('matchmaking', '0001_initial'), 
    ]

    operations = [
        migrations.CreateModel(
            name='PersonalInfo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('email', models.EmailField(blank=True, max_length=255, null=True)),
                ('preferred_name', models.CharField(blank=True, max_length=100, null=True)),
                ('gender', models.CharField(choices=[('M', 'Male'), ('F', 'Female')], max_length=1)),
                ('bride_or_groom', models.CharField(choices=[('B', 'Bride'), ('G', 'Groom')], max_length=1)),
                ('date_of_birth', models.DateField()),
                ('age', models.PositiveIntegerField()),
                ('nic', models.CharField(max_length=20, unique=True)),
                ('whatsapp', models.CharField(blank=True, max_length=20, null=True)),
                ('address', models.TextField()),
                ('province', models.CharField(max_length=100)),
                ('district', models.CharField(max_length=100)),
                ('city', models.CharField(max_length=100)),
                ('height', models.PositiveIntegerField(default=160, help_text='Height in cm')),
                ('weight', models.PositiveIntegerField(default=60, help_text='Weight in kg')),
                ('body_type', models.CharField(blank=True, max_length=100, null=True)),
                ('skin_tone', models.CharField(blank=True, max_length=100, null=True)),
                ('highest_qualifications', django.contrib.postgres.fields.ArrayField(base_field=models.CharField(max_length=100), blank=True, default=list, size=None)),
                ('occupation', models.CharField(blank=True, max_length=255, null=True)),
                ('monthly_income', models.DecimalField(decimal_places=2, default=0.0, max_digits=12)),
                ('religion', models.CharField(max_length=100)),
                ('caste', models.CharField(max_length=100)),
                ('horoscope_available', models.BooleanField(default=False)),
                ('birth_time', models.CharField(blank=True, max_length=50, null=True)),
                ('birth_place', models.CharField(blank=True, max_length=255, null=True)),
                ('nakatha', models.CharField(blank=True, max_length=255, null=True)),
                ('profile_picture', models.ImageField(blank=True, null=True, upload_to='matchmaking/profiles/')),
                ('horoscope_image', models.ImageField(blank=True, null=True, upload_to='matchmaking/horoscopes/')),
                ('family_income', models.DecimalField(decimal_places=2, default=0.0, max_digits=12)),
                ('family_background', models.CharField(default='Moderate', max_length=20)),
            ],
        ),
        migrations.CreateModel(
            name='PartnerPreference',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('min_age', models.PositiveIntegerField(default=18)),
                ('max_age', models.PositiveIntegerField(default=60)),
                ('min_height', models.PositiveIntegerField(default=120, help_text='in cm')),
                ('max_height', models.PositiveIntegerField(default=220, help_text='in cm')),
                ('min_income', models.DecimalField(decimal_places=2, default=0.0, max_digits=12)),
                ('preferred_religions', django.contrib.postgres.fields.ArrayField(base_field=models.CharField(max_length=100), blank=True, default=list, size=None)),
                ('preferred_districts', django.contrib.postgres.fields.ArrayField(base_field=models.CharField(max_length=100), blank=True, default=list, size=None)),
                ('personal_info', models.OneToOneField(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='preferences', to='matchmaking.personalinfo')),
            ],
        ),
    ]