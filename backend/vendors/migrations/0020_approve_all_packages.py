from django.db import migrations


def approve_all_packages(apps, schema_editor):
    ServicePackage = apps.get_model("vendors", "ServicePackage")
    # Historical rows use inconsistent casing ('Pending'/'pending',
    # 'Approved'/'approved', 'Rejected'/'rejected') across migrations
    # 0010 -> 0018. The admin-approval gate is removed, so every package
    # — regardless of its prior status — goes live.
    ServicePackage.objects.update(status="approved")


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('vendors', '0019_alter_servicepackage_status'),
    ]

    operations = [
        migrations.RunPython(approve_all_packages, noop_reverse),
    ]
