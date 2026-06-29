"""
python manage.py seed_data

Seeds:
  - VendorCategories
  - Vendors + Packages
  - Demo CoupleProfile
  - System Proposal for demo couple
  - CouplePreference
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from decimal import Decimal

User = get_user_model()


CATEGORIES = [
    {"name": "Venue",       "icon": "🏛"},
    {"name": "Photography", "icon": "📷"},
    {"name": "Catering",    "icon": "🍽"},
    {"name": "Music",       "icon": "🎵"},
    {"name": "Decor",       "icon": "🌸"},
]

VENDORS = [
    {
        "category": "Venue",
        "name": "Grand Monarch Hall",
        "description": "Premium AC banquet hall in Colombo 7",
        "district": "Colombo",
        "rating": "4.8",
        "packages": [
            {"name": "Silver package",  "detail": "300 pax · AC banquet · 8 hrs",         "price": "350000", "pax_count": 300, "duration_hrs": 8},
            {"name": "Gold package",    "detail": "300 pax · 10 hrs · premium setup + valet", "price": "450000", "pax_count": 300, "duration_hrs": 10},
        ],
    },
    {
        "category": "Venue",
        "name": "Orchid Gardens",
        "description": "Outdoor garden venue · Battaramulla",
        "district": "Colombo",
        "rating": "4.5",
        "packages": [
            {"name": "Garden ceremony", "detail": "200 pax · natural outdoor setting",      "price": "280000", "pax_count": 200, "duration_hrs": 6},
            {"name": "Canopy gala",     "detail": "200 pax · draped canopy + lighting",     "price": "380000", "pax_count": 200, "duration_hrs": 8},
        ],
    },
    {
        "category": "Photography",
        "name": "Capture Moments Studio",
        "description": "Award-winning wedding photographers",
        "district": "Colombo",
        "rating": "4.9",
        "packages": [
            {"name": "Full day",        "detail": "2 photographers · edited album · 500 prints", "price": "180000"},
            {"name": "Full day + drone","detail": "2 photographers + drone · cinematic reel",    "price": "260000"},
        ],
    },
    {
        "category": "Photography",
        "name": "LensArt Studio",
        "description": "Contemporary fine-art photography",
        "district": "Kandy",
        "rating": "4.6",
        "packages": [
            {"name": "Half day",  "detail": "1 photographer · digital gallery",           "price": "140000"},
            {"name": "Full day",  "detail": "1 photographer + assistant · album",         "price": "190000"},
        ],
    },
    {
        "category": "Catering",
        "name": "Royal Catering Co.",
        "description": "Multi-cuisine banquet catering · 150+ pax",
        "district": "Colombo",
        "rating": "4.7",
        "packages": [
            {"name": "Buffet 150 pax", "detail": "Sri Lankan & Western menu",             "price": "270000", "pax_count": 150},
            {"name": "Plated 200 pax", "detail": "5-course plated · live stations",       "price": "380000", "pax_count": 200},
        ],
    },
    {
        "category": "Catering",
        "name": "Spice Garden",
        "description": "Authentic Sri Lankan vegetarian-friendly cuisine",
        "district": "Gampaha",
        "rating": "4.4",
        "packages": [
            {"name": "Traditional 100",  "detail": "Sri Lankan rice & curry vegetarian spread", "price": "210000", "pax_count": 100},
            {"name": "Extended 150",     "detail": "Traditional + dessert counter",              "price": "300000", "pax_count": 150},
        ],
    },
    {
        "category": "Music",
        "name": "Colombo Beats",
        "description": "Premier live band & entertainment",
        "district": "Colombo",
        "rating": "4.8",
        "packages": [
            {"name": "Live band 4 hrs",    "detail": "6 piece ensemble · MC included",         "price": "120000", "duration_hrs": 4},
            {"name": "Full evening 6 hrs", "detail": "Band + DJ switchover · MC + lighting",   "price": "175000", "duration_hrs": 6},
        ],
    },
    {
        "category": "Music",
        "name": "Melody Events",
        "description": "DJ & sound production specialists",
        "district": "Colombo",
        "rating": "4.3",
        "packages": [
            {"name": "DJ 4 hrs", "detail": "Pro DJ · PA system · lights",             "price": "65000",  "duration_hrs": 4},
            {"name": "DJ 8 hrs", "detail": "Full evening · smoke machine included",   "price": "95000",  "duration_hrs": 8},
        ],
    },
    {
        "category": "Decor",
        "name": "Blooms & Bliss",
        "description": "Floral & draping specialists — traditional & modern",
        "district": "Colombo",
        "rating": "4.7",
        "packages": [
            {"name": "Full decoration", "detail": "Stage · tables · entrance arch",         "price": "85000"},
            {"name": "Premium floral",  "detail": "Full decor + fresh import flowers",      "price": "145000"},
        ],
    },
    {
        "category": "Decor",
        "name": "Silk & Petal",
        "description": "Elegant minimalist décor · classic style",
        "district": "Gampaha",
        "rating": "4.5",
        "packages": [
            {"name": "Classic set", "detail": "White & gold theme · stage + tables",    "price": "72000"},
            {"name": "Luxury set",  "detail": "Chandelier · draping · full venue",      "price": "130000"},
        ],
    },
]


class Command(BaseCommand):
    help = "Seed vendors, categories, demo couple, and system proposal"

    def handle(self, *args, **kwargs):
        from vendors.models import VendorCategory, Vendor, VendorPackage
        from accounts.models import CoupleProfile
        from proposals.models import Proposal, ProposalItem
        from matching.models import CouplePreference

        self.stdout.write("── Seeding categories…")
        cat_map = {}
        for c in CATEGORIES:
            obj, _ = VendorCategory.objects.get_or_create(name=c["name"], defaults={"icon": c["icon"]})
            cat_map[c["name"]] = obj

        self.stdout.write("── Seeding vendors & packages…")
        pkg_map = {}   # vendor_name → first package (for demo proposal)
        for v_data in VENDORS:
            vendor, _ = Vendor.objects.get_or_create(
                name=v_data["name"],
                defaults={
                    "category":    cat_map[v_data["category"]],
                    "description": v_data["description"],
                    "district":    v_data.get("district", ""),
                    "rating":      Decimal(v_data.get("rating", "4.5")),
                },
            )
            for p_data in v_data["packages"]:
                pkg, _ = VendorPackage.objects.get_or_create(
                    vendor=vendor,
                    name=p_data["name"],
                    defaults={
                        "detail":       p_data.get("detail", ""),
                        "price":        Decimal(p_data["price"]),
                        "pax_count":    p_data.get("pax_count"),
                        "duration_hrs": p_data.get("duration_hrs"),
                    },
                )
            # Track first package per category for system proposal
            if v_data["category"] not in pkg_map:
                pkg_map[v_data["category"]] = VendorPackage.objects.filter(vendor=vendor).first()

        self.stdout.write("── Seeding demo couple…")
        user, _ = User.objects.get_or_create(
            username="nimal.k@gmail.com",
            defaults={
                "email":      "nimal.k@gmail.com",
                "first_name": "Nimal",
                "last_name":  "Karunaratne",
                "phone":      "+94771234567",
                "role":       User.ROLE_COUPLE,
            },
        )
        if _:
            user.set_password("demo1234")
            user.save()

        couple, _ = CoupleProfile.objects.get_or_create(
            groom=user,
            defaults={
                "couple_id":     "WL-2024-0047",
                "bride_name":    "Kavya Perera",
                "bride_email":   "kavya.p@gmail.com",
                "wedding_date":  "2026-02-14",
                "guest_count":   180,
                "budget_min":    Decimal("1000000"),
                "budget_max":    Decimal("1400000"),
                "district":      "Colombo",
                "special_notes": "Traditional Sinhala Buddhist ceremony. Vegetarian option required for 40 guests. No pork.",
                "verified":      True,
            },
        )

        CouplePreference.objects.get_or_create(
            couple=couple,
            defaults={
                "req_religion":       "Buddhism",
                "req_district":       "Colombo",
                "w_venue_capacity":   0.8,
                "w_photography":      0.7,
                "w_catering_style":   0.6,
                "w_music_type":       0.5,
                "w_decor_style":      0.5,
                "w_budget_strict":    0.7,
                "prefers_outdoor":    False,
                "prefers_traditional": True,
                "prefers_vegetarian": True,
                "prefers_live_music": True,
            },
        )

        self.stdout.write("── Seeding system proposal…")
        if not Proposal.objects.filter(couple=couple, source=Proposal.SOURCE_SYSTEM).exists():
            proposal = Proposal.objects.create(
                couple=couple,
                source=Proposal.SOURCE_SYSTEM,
                status=Proposal.STATUS_PENCIL_BOOKED,
                admin_notes="Curated for traditional Buddhist ceremony with 180 guests.",
            )
            # One package per category
            for cat_name in ["Venue", "Photography", "Catering", "Music", "Decor"]:
                pkg = pkg_map.get(cat_name)
                if pkg:
                    ProposalItem.objects.create(proposal=proposal, package=pkg, price_snapshot=pkg.price)

            proposal.compute_totals()
            proposal.set_pencil_booked()
            proposal.save()
            self.stdout.write(f"   Created proposal #{proposal.pk} — total LKR {proposal.total:,.0f}")

        self.stdout.write(self.style.SUCCESS("✓ Seed complete!"))
        self.stdout.write(f"  Demo login: nimal.k@gmail.com / demo1234")
        self.stdout.write(f"  Admin:      python manage.py createsuperuser")
