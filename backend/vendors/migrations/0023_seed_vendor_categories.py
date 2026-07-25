from django.db import migrations


# Mirrors the values previously hardcoded in ServiceAgent.CATEGORY_CHOICES
# (backend/vendors/models.py) and frontend/src/app/marketplace/categories.js,
# so existing vendors/packages keep working against the same category names.
SEED_CATEGORIES = [
    ("Photography", "photography", "\U0001F4F8"),
    ("Catering", "catering", "\U0001F37D️"),
    ("Decoration", "decoration", "✨"),
    ("Music", "music", "\U0001F3B5"),
    ("Makeup", "makeup", "\U0001F484"),
    ("Venue", "venue", "\U0001F3DB️"),
    ("Transport", "transport", "\U0001F697"),
    ("Cake", "cake", "\U0001F382"),
    ("Dress", "dress", "\U0001F457"),
    ("Jewellery", "jewellery", "\U0001F48D"),
    ("Planning", "planning", "\U0001F4CB"),
]


def seed_categories(apps, schema_editor):
    VendorCategory = apps.get_model("vendors", "VendorCategory")
    for name, slug, icon in SEED_CATEGORIES:
        VendorCategory.objects.get_or_create(
            name=name,
            defaults={"slug": slug, "icon": icon, "is_active": True},
        )


def unseed_categories(apps, schema_editor):
    VendorCategory = apps.get_model("vendors", "VendorCategory")
    VendorCategory.objects.filter(
        name__in=[name for name, _, _ in SEED_CATEGORIES]
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("vendors", "0022_vendorcategory"),
    ]

    operations = [
        migrations.RunPython(seed_categories, unseed_categories),
    ]
