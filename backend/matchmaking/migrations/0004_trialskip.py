import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('matchmaking', '0003_partnerpreference_accepts_children_and_more'),
    ]

    operations = [
        migrations.CreateModel(
            name='TrialSkip',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('candidate', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='skips_received', to='matchmaking.personalinfo')),
                ('viewer', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='skips_sent', to='matchmaking.personalinfo')),
            ],
            options={
                'db_table': 'matchmaking_trial_skip',
                'unique_together': {('viewer', 'candidate')},
            },
        ),
    ]
