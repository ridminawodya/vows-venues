"""
Seeds 10 fresh matchmaking seekers (5 male / 5 female) with NO existing
MatchInterest/MatchResult/Conversation between them — unlike
seed_demo_data's pair, these are meant to be browsed and matched through
by hand, end to end: matchmaking feed -> I'm Interested -> pay to unlock
chat -> Couple Room chat -> confirm -> wedding services.

Idempotent/additive, same pattern as seed_demo_data.py: safe to re-run.
"""
import datetime
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from matchmaking.models import PersonalInfo as MMPersonalInfo, PartnerPreference as MMPartnerPreference
from profiles.models import Profile, Horoscope
from profiles.promotion import promote_personal_info_to_profile

User = get_user_model()

DEMO_PASSWORD = "DemoPass123!"
TODAY = datetime.date.today()


def age_from_dob(dob):
    return TODAY.year - dob.year - ((TODAY.month, TODAY.day) < (dob.month, dob.day))


def make_nic(dob, gender, seq):
    yy = dob.strftime('%y')
    doy = dob.timetuple().tm_yday
    if gender == 'F':
        doy += 500
    return f"{yy}{doy:03d}{seq:03d}W"


def get_or_create_user(email, **fields):
    user = User.objects.filter(email=email).first()
    if user:
        return user, False
    password = fields.pop('password', DEMO_PASSWORD)
    user = User.objects.create_user(email=email, password=password, **fields)
    return user, True


WALKTHROUGH_SEEKERS = [
    (1, "walk_kasun@example.com", "Kasun", "Bandara", "M",
     datetime.date(1991, 1, 10), "Colombo", "Western", "Buddhist", "Govigama",
     "Product Manager", "WSO2", 300000, ["BSc IT"], ["running", "chess"]),
    (2, "walk_ravindu@example.com", "Ravindu", "Silva", "M",
     datetime.date(1989, 6, 22), "Kalutara", "Western", "Catholic", "Karava",
     "Architect", "Design Consortium", 260000, ["BSc Architecture"], ["sketching", "travel"]),
    (3, "walk_tharindu@example.com", "Tharindu", "Gunawardena", "M",
     datetime.date(1993, 3, 5), "Kandy", "Central", "Buddhist", "Govigama",
     "Data Scientist", "Sysco Labs", 280000, ["MSc Data Science"], ["cycling", "gaming"]),
    (4, "walk_isuru@example.com", "Isuru", "Jayawardena", "M",
     datetime.date(1990, 9, 18), "Galle", "Southern", "Buddhist", "Govigama",
     "Civil Engineer", "Maga Engineering", 240000, ["BSc Engineering"], ["swimming", "photography"]),
    (5, "walk_dulan@example.com", "Dulan", "Rathnayake", "M",
     datetime.date(1992, 12, 1), "Matara", "Southern", "Buddhist", "Govigama",
     "Chartered Accountant", "Ernst & Young", 300000, ["ACA"], ["badminton", "reading"]),
    (6, "walk_hansi@example.com", "Hansi", "Perera", "F",
     datetime.date(1994, 4, 12), "Colombo", "Western", "Buddhist", "Govigama",
     "UX Designer", "Sysco Labs", 200000, ["BDes"], ["painting", "yoga"]),
    (7, "walk_menaka@example.com", "Menaka", "Fernando", "F",
     datetime.date(1993, 8, 27), "Negombo", "Western", "Catholic", "Karava",
     "Pharmacist", "Asiri Hospitals", 190000, ["BPharm"], ["cooking", "hiking"]),
    (8, "walk_ruvini@example.com", "Ruvini", "Wijesinghe", "F",
     datetime.date(1995, 2, 14), "Kandy", "Central", "Buddhist", "Govigama",
     "Software Engineer", "IFS", 250000, ["BSc Computer Science"], ["dancing", "music"]),
    (9, "walk_chathuri@example.com", "Chathuri", "Rajapaksa", "F",
     datetime.date(1991, 11, 30), "Matara", "Southern", "Buddhist", "Govigama",
     "HR Manager", "MAS Holdings", 220000, ["MBA HR"], ["gardening", "travel"]),
    (10, "walk_nadeesha@example.com", "Nadeesha", "Karunaratne", "F",
     datetime.date(1996, 5, 8), "Kurunegala", "North Western", "Buddhist", "Govigama",
     "Architect", "P&T Architects", 210000, ["BSc Architecture"], ["sketching", "cycling"]),
]


class Command(BaseCommand):
    help = "Seed 10 fresh matchmaking seekers (5M/5F), fully profiled, with no interests/matches between them yet — for a hand-driven matchmaking-to-wedding-services walkthrough."

    def handle(self, *args, **options):
        with transaction.atomic():
            self.stdout.write(self.style.MIGRATE_HEADING("Seeding walkthrough seekers..."))
            created_emails = []

            for idx, email, first, last, gender, dob, district, province, religion, caste, occ, company, income, quals, hobbies in WALKTHROUGH_SEEKERS:
                user, created = get_or_create_user(
                    email, first_name=first, last_name=last, phone=f"076{2000000 + idx}",
                    role='seeker', service_mode='matchmaking', date_of_birth=dob,
                )

                bride_or_groom = 'G' if gender == 'M' else 'B'
                # NOTE: matchmaking.PersonalInfo's live schema is narrower than
                # what seed_demo_data.py passes (no user/company/languages/
                # personality/family_type/etc. fields exist on the model or
                # DB table) — only real fields are passed here.
                personal_info, _ = MMPersonalInfo.objects.update_or_create(
                    nic=make_nic(dob, gender, idx),
                    defaults=dict(
                        email=email, preferred_name=first, gender=gender,
                        bride_or_groom=bride_or_groom, date_of_birth=dob, age=age_from_dob(dob),
                        whatsapp=user.phone, address=f"No. {20 + idx}, Lake Road, {district}",
                        province=province, district=district, city=district,
                        height=176 if gender == 'M' else 163, weight=72 if gender == 'M' else 56,
                        body_type="Average", skin_tone="Fair",
                        highest_qualifications=quals, occupation=occ,
                        monthly_income=Decimal(income), religion=religion, caste=caste,
                        horoscope_available=True, birth_time="07:15 AM", birth_place=district,
                        smoking="No", drinking="No",
                        hobbies=hobbies,
                        family_background="Moderate",
                        family_income=Decimal(income) * 2,
                    )
                )

                # NOTE: max_income/preferred_provinces don't exist on the live
                # PartnerPreference model either — only real fields passed.
                MMPartnerPreference.objects.update_or_create(
                    personal_info=personal_info,
                    defaults=dict(
                        min_age=max(18, age_from_dob(dob) - 5), max_age=age_from_dob(dob) + 5,
                        min_height=150, max_height=190,
                        min_income=50000,
                        preferred_religions=[religion], preferred_castes=[caste],
                        preferred_districts=[district],
                        preferred_educations=[], preferred_occupations=[],
                        preferred_family_backgrounds=["Moderate"],
                        smoking_acceptable=["No"], drinking_acceptable=["No", "Occasional"],
                        accepts_children="Doesn't Matter", horoscope_required=False,
                    )
                )

                profile = promote_personal_info_to_profile(user, personal_info)
                profile.bio = f"{first} is a {occ.lower()} from {district} looking for a life partner."
                profile.is_verified = True
                profile.save(update_fields=['bio', 'is_verified'])

                Horoscope.objects.update_or_create(
                    profile=profile,
                    defaults=dict(
                        matching_enabled=True,
                        parsed_data={"nakatha": "Rohini", "planet": "Moon"},
                        status='pending',
                    )
                )

                created_emails.append((email, gender))
                self.stdout.write(f"  {'M' if gender == 'M' else 'F'} #{idx}: {email} ({'new' if created else 'existing'})")

        self.stdout.write(self.style.SUCCESS(
            f"\nDone. {len(created_emails)} walkthrough seekers ready, password '{DEMO_PASSWORD}' for all."
        ))
        self.stdout.write("No MatchInterest/MatchResult between them — browse the feed and match by hand:")
        for email, gender in created_emails:
            self.stdout.write(f"  {'Male  ' if gender == 'M' else 'Female'}  {email}")
