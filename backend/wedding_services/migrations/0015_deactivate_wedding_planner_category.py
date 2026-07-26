from django.db import migrations


def deactivate_planner(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    ServiceCategory.objects.filter(key="planner").update(is_active=False)


def reactivate_planner(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    ServiceCategory.objects.filter(key="planner").update(is_active=True)


class Migration(migrations.Migration):

    dependencies = [
        ("wedding_services", "0014_seed_category_preference_fields"),
    ]

    operations = [
        migrations.RunPython(deactivate_planner, reactivate_planner),
    ]
