"""
Management command to seed the database with dummy data.

Usage:
    python manage.py seed_dummy_data
    python manage.py seed_dummy_data --clear   # wipe existing data first
"""
from django.core.management.base import BaseCommand
from wedding.models import CustomerRequirement, VendorPackage   # adjust 'wedding' to your app name


DUMMY_PACKAGES = [
    {
        "vendor_name":  "Elegant Events Co.",
        "package_name": "Royal Gold Package",
        "price":        850000,
        "capacity":     300,
        "location":     "Colombo",
        "contact":      "info@elegantevents.lk",
        "rating":       4.8,
        "description":  "Full luxury wedding experience with premium catering, 5-star venue, and complete coordination.",
        "status":       "Pending",
        "venue": True,  "catering": True,  "photography": True,  "decoration": True,
        "music": True,  "makeup":   True,  "transport":   True,  "cake":       True,
        "dress": False, "jewellery": False, "planner": True, "hall": True,
    },
    {
        "vendor_name":  "Dream Day Planners",
        "package_name": "Classic Bloom Package",
        "price":        480000,
        "capacity":     150,
        "location":     "Kandy",
        "contact":      "contact@dreamday.lk",
        "rating":       4.5,
        "description":  "Traditional Kandyan wedding package with floral arrangements and photography.",
        "status":       "Approved",
        "venue": True,  "catering": True,  "photography": True,  "decoration": True,
        "music": False, "makeup":   True,  "transport":   False, "cake":       True,
        "dress": True,  "jewellery": False, "planner": False, "hall": False,
    },
    {
        "vendor_name":  "Sunrise Weddings",
        "package_name": "Garden Romance",
        "price":        320000,
        "capacity":     100,
        "location":     "Galle",
        "contact":      "hello@sunrisewed.lk",
        "rating":       4.2,
        "description":  "Outdoor beachside garden ceremony package with photography and sound.",
        "status":       "Pending",
        "venue": True,  "catering": False, "photography": True,  "decoration": True,
        "music": True,  "makeup":   False, "transport":   False, "cake":       False,
        "dress": False, "jewellery": False, "planner": False, "hall": False,
    },
    {
        "vendor_name":  "Grand Celebrations",
        "package_name": "Diamond Elite",
        "price":        1200000,
        "capacity":     500,
        "location":     "Colombo",
        "contact":      "vip@grandcelebrations.lk",
        "rating":       4.9,
        "description":  "All-inclusive ultra-premium package with every service covered end-to-end.",
        "status":       "Approved",
        "venue": True,  "catering": True,  "photography": True,  "decoration": True,
        "music": True,  "makeup":   True,  "transport":   True,  "cake":       True,
        "dress": True,  "jewellery": True, "planner": True,  "hall": True,
    },
    {
        "vendor_name":  "Simple Vows",
        "package_name": "Budget Bliss",
        "price":        180000,
        "capacity":     80,
        "location":     "Negombo",
        "contact":      "info@simplevows.lk",
        "rating":       3.1,
        "description":  "Entry-level catering and photography package for small ceremonies.",
        "status":       "Rejected",
        "venue": False, "catering": True,  "photography": True,  "decoration": False,
        "music": False, "makeup":   False, "transport":   False, "cake":       True,
        "dress": False, "jewellery": False, "planner": False, "hall": False,
    },
]

DUMMY_CUSTOMERS = [
    {
        "full_name":    "Nimasha Perera",
        "email":        "nimasha@gmail.com",
        "phone":        "0771234567",
        "wedding_date": "2026-09-14",
        "location":     "Colombo",
        "guest_count":  250,
        "budget":       900000,
        "notes":        "Prefer indoor grand hall.",
        "status":       "Pending",
        "venue": True,  "catering": True,  "photography": True,  "decoration": True,
        "music": True,  "makeup":   True,  "transport":   True,  "cake":       True,
        "dress": False, "jewellery": False, "planner": True, "hall": True,
    },
    {
        "full_name":    "Kasun Silva",
        "email":        "kasun@gmail.com",
        "phone":        "0772345678",
        "wedding_date": "2026-08-20",
        "location":     "Kandy",
        "guest_count":  120,
        "budget":       500000,
        "notes":        "Traditional ceremony preferred.",
        "status":       "Pending",
        "venue": True,  "catering": True,  "photography": True,  "decoration": True,
        "music": False, "makeup":   True,  "transport":   False, "cake":       True,
        "dress": True,  "jewellery": False, "planner": False, "hall": False,
    },
    {
        "full_name":    "Amaya Fernando",
        "email":        "amaya@gmail.com",
        "phone":        "0773456789",
        "wedding_date": "2026-10-05",
        "location":     "Galle",
        "guest_count":  80,
        "budget":       350000,
        "notes":        "Would love a beach setting.",
        "status":       "Pending",
        "venue": True,  "catering": False, "photography": True,  "decoration": True,
        "music": True,  "makeup":   False, "transport":   False, "cake":       False,
        "dress": False, "jewellery": False, "planner": False, "hall": False,
    },
]


class Command(BaseCommand):
    help = "Seed the database with dummy vendor packages and customer requirements"

    def add_arguments(self, parser):
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Delete existing data before seeding",
        )

    def handle(self, *args, **options):
        if options["clear"]:
            VendorPackage.objects.all().delete()
            CustomerRequirement.objects.all().delete()
            self.stdout.write(self.style.WARNING("Existing data cleared."))

        # Seed packages
        for pkg_data in DUMMY_PACKAGES:
            VendorPackage.objects.get_or_create(
                vendor_name=pkg_data["vendor_name"],
                package_name=pkg_data["package_name"],
                defaults=pkg_data,
            )
        self.stdout.write(self.style.SUCCESS(f"✅ {len(DUMMY_PACKAGES)} vendor packages seeded."))

        # Seed customers
        for cust_data in DUMMY_CUSTOMERS:
            CustomerRequirement.objects.get_or_create(
                email=cust_data["email"],
                defaults=cust_data,
            )
        self.stdout.write(self.style.SUCCESS(f"✅ {len(DUMMY_CUSTOMERS)} customer requirements seeded."))

        self.stdout.write(self.style.SUCCESS("Done! Run the server and visit /api/dashboard/ to verify."))
