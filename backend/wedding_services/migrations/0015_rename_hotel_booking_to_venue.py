from django.db import migrations

# The "venue" ServiceCategory was seeded (0002_seed_categories.py) with the
# label "Hotel Booking", while the vendor-side category with the same
# meaning is labelled "Venue" (VendorCategory). That mismatch is why so much
# alias-matching code exists (backend/engagements/matching.py,
# frontend/src/lib/servicePreferenceFields.ts,
# frontend/src/app/marketplace/vendor-dashboard/packages/page.jsx) to line
# the two up. Renaming the label to "Venue" here makes the two sides match
# on label text directly, so a vendor's package preferences and a marriage
# seeker's wedding-services preferences show under the same name.
OLD_LABEL = "Hotel Booking"
NEW_LABEL = "Venue"


def rename_forward(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    ServiceCategory.objects.filter(key="venue", label=OLD_LABEL).update(label=NEW_LABEL)


def rename_backward(apps, schema_editor):
    ServiceCategory = apps.get_model("wedding_services", "ServiceCategory")
    ServiceCategory.objects.filter(key="venue", label=NEW_LABEL).update(label=OLD_LABEL)


class Migration(migrations.Migration):

    dependencies = [
        ("wedding_services", "0014_seed_category_preference_fields"),
    ]

    operations = [
        migrations.RunPython(rename_forward, rename_backward),
    ]
