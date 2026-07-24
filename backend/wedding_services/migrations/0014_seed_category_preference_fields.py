from django.db import migrations

# Snapshot of the values previously hardcoded on the frontend (shared
# frontend/src/lib/servicePreferenceFields.ts), mapped onto the real
# ServiceCategory.key values seeded by 0002_seed_categories.py. "planner",
# "hall", and "poruwa" had no dedicated entry there (they silently fell back
# to a generic default pair) — seeded here with that same default pair so
# behavior is unchanged until an admin customizes them.
FIELDS_BY_CATEGORY_KEY = {
    "dowry": [
        ("budget", "Budget range", ["Under 500k", "500k–1M", "1M–2M", "Above 2M"]),
        ("type", "Type", ["Cash", "Property", "Mixed"]),
    ],
    "venue": [
        ("district", "District", ["Colombo", "Kandy", "Galle", "Negombo"]),
        ("rating", "Star rating", ["3 Star", "4 Star", "5 Star"]),
    ],
    "photography": [
        ("style", "Style", ["Candid", "Traditional", "Cinematic"]),
        ("package", "Package", ["Photo only", "Photo + Video"]),
    ],
    "catering": [
        ("cuisine", "Cuisine", ["Sri Lankan", "Indian", "Chinese", "Mixed"]),
        ("service", "Service style", ["Buffet", "Plated"]),
    ],
    "transport": [
        ("vehicle", "Vehicle", ["Luxury Car", "Vintage Car", "Van", "Limousine"]),
        ("count", "Vehicles", ["1", "2", "3+"]),
    ],
    "decoration": [
        ("theme", "Theme", ["Floral", "Modern", "Traditional", "Rustic"]),
        ("color", "Colour", ["Pink", "Gold", "White", "Red"]),
    ],
    "music": [
        ("type", "Type", ["DJ", "Live Band", "Both"]),
        ("genre", "Genre", ["Pop", "Traditional", "Mixed"]),
    ],
    "cake": [
        ("flavor", "Flavour", ["Chocolate", "Vanilla", "Fruit", "Red Velvet"]),
        ("tiers", "Tiers", ["1", "2", "3", "4+"]),
    ],
    "dress": [
        ("style", "Style", ["Ball Gown", "Mermaid", "A-Line", "Saree"]),
        ("color", "Colour", ["White", "Ivory", "Red", "Gold"]),
    ],
    "jewellery": [
        ("metal", "Metal", ["Gold", "Platinum", "White Gold"]),
        ("budget", "Budget", ["Under 200k", "200k–500k", "Above 500k"]),
    ],
    "planner": [
        ("budget", "Budget range", ["Low", "Medium", "High"]),
        ("priority", "Priority", ["Nice to have", "Important", "Must have"]),
    ],
    "hall": [
        ("budget", "Budget range", ["Low", "Medium", "High"]),
        ("priority", "Priority", ["Nice to have", "Important", "Must have"]),
    ],
    "poruwa": [
        ("budget", "Budget range", ["Low", "Medium", "High"]),
        ("priority", "Priority", ["Nice to have", "Important", "Must have"]),
    ],
}


def seed_fields(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    CategoryPreferenceField = apps.get_model("wedding_services", "CategoryPreferenceField")
    for category_key, fields in FIELDS_BY_CATEGORY_KEY.items():
        category = ServiceCategory.objects.filter(key=category_key).first()
        if not category:
            continue
        for order, (key, label, options) in enumerate(fields):
            CategoryPreferenceField.objects.get_or_create(
                category=category, key=key,
                defaults={"label": label, "options": options, "order": order},
            )


def unseed_fields(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    CategoryPreferenceField = apps.get_model("wedding_services", "CategoryPreferenceField")
    CategoryPreferenceField.objects.filter(
        category__key__in=FIELDS_BY_CATEGORY_KEY.keys()
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("wedding_services", "0013_categorypreferencefield"),
    ]

    operations = [
        migrations.RunPython(seed_fields, unseed_fields),
    ]
