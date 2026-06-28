from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("vendors", "0003_availability_portfolioimage"),
    ]

    operations = [
        migrations.AddField(
            model_name="availability",
            name="booking_reason",
            field=models.TextField(
                blank=True,
                default=""
            ),
        ),

        migrations.AddField(
            model_name="availability",
            name="cancel_reason",
            field=models.TextField(
                blank=True,
                default=""
            ),
        ),
    ]