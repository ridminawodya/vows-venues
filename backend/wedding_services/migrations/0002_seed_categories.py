from django.db import migrations

CATEGORIES = [
    {"key": "dowry", "label": "Dowry Planning", "icon": "🎁", "order": 1},
    {"key": "venue", "label": "Hotel Booking", "icon": "🏨", "order": 2},
    {"key": "photography", "label": "Photography", "icon": "📸", "order": 3},
    {"key": "catering", "label": "Catering", "icon": "🍽", "order": 4},
    {"key": "transport", "label": "Transport", "icon": "🚗", "order": 5},
    {"key": "decoration", "label": "Decorations", "icon": "🌸", "order": 6},
    {"key": "music", "label": "Music & DJ", "icon": "🎵", "order": 7},
    {"key": "cake", "label": "Cake", "icon": "🎂", "order": 8},
    {"key": "dress", "label": "Wedding Dress", "icon": "👗", "order": 9},
    {"key": "jewellery", "label": "Jewellery", "icon": "💎", "order": 10},
    {"key": "planner", "label": "Wedding Planner", "icon": "🤵", "order": 11},
    {"key": "hall", "label": "Reception Hall", "icon": "🏰", "order": 12},
    {"key": "poruwa", "label": "Poruwa", "icon": "🏰", "order": 13},
]


def seed_categories(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    for cat in CATEGORIES:
        ServiceCategory.objects.update_or_create(key=cat["key"], defaults=cat)


def remove_categories(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    ServiceCategory.objects.filter(key__in=[c["key"] for c in CATEGORIES]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("wedding_services", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_categories, remove_categories),
    ]
