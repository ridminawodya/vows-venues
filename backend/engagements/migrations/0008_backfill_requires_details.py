from django.db import migrations


def backfill_requires_details(apps, schema_editor):
    ChecklistItem = apps.get_model("engagements", "ChecklistItem")
    ChecklistItem.objects.filter(
        kind="task",
        added_by="system",
        title__startswith="Share your ",
        title__contains=" requirements with ",
    ).update(requires_details=True)


class Migration(migrations.Migration):

    dependencies = [
        ("engagements", "0007_checklistitem_details_notes_and_more"),
    ]

    operations = [
        migrations.RunPython(backfill_requires_details, migrations.RunPython.noop),
    ]
