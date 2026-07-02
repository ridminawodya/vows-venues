from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('vendors', '0009_remove_availability_reason'),
    ]

    operations = [
        migrations.AddField(
            model_name='servicepackage',
            name='status',
            field=models.CharField(
                choices=[('Pending', 'Pending'), ('Approved', 'Approved'), ('Rejected', 'Rejected')],
                default='Pending',
                max_length=20,
            ),
        ),
    ]