"""
Seeds ~50 realistic matchmaking users (mixed grooms/brides) spanning a wide
spread of religion, caste, district, occupation, income, body type, smoking/
drinking habits and partner-preference combinations — so that any filter or
preference a real user selects on the matchmaking feed has at least one match
in the pool.

Idempotent/additive, same pattern as seed_walkthrough_users.py: safe to re-run.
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

DEMO_PASSWORD = "Wedding@123"
TODAY = datetime.date.today()


def age_from_dob(dob):
    return TODAY.year - dob.year - ((TODAY.month, TODAY.day) < (dob.month, dob.day))


def make_nic(dob, gender, seq):
    yy = dob.strftime('%y')
    doy = dob.timetuple().tm_yday
    if gender == 'F':
        doy += 500
    return f"{yy}{doy:03d}{seq:03d}V"


def get_or_create_user(email, **fields):
    user = User.objects.filter(email=email).first()
    if user:
        return user, False
    password = fields.pop('password', DEMO_PASSWORD)
    user = User.objects.create_user(email=email, password=password, **fields)
    return user, True


RELIGIONS = ["Buddhist", "Hindu", "Christian", "Muslim", "Other"]
CASTES = ["Govi", "Karava", "Durava", "Salagama", "Rada", "Other", "Any"]
BODY_TYPES = ["Slim", "Average", "Athletic", "Heavy"]
NAKATHAS = ["Aswida", "Berana", "Kethi", "Rohini", "Muwasira", "Ada", "Punasal", "Pusha", "Aslesha"]
QUALIFICATIONS = ["GCE O/L", "GCE A/L", "Diploma", "Bachelors", "Masters", "PhD", "Professional"]
HOBBIES_POOL = ["Reading", "Traveling", "Cooking", "Music", "Dancing", "Photography",
                "Gardening", "Yoga", "Hiking", "Movies", "Gaming", "Sports"]
DISTRICTS = ["Colombo", "Gampaha", "Kandy", "Galle", "Kalutara", "Kurunegala", "Jaffna", "Matara"]
DISTRICT_PROVINCE = {
    "Colombo": "Western", "Gampaha": "Western", "Kalutara": "Western",
    "Kandy": "Central", "Galle": "Southern", "Matara": "Southern",
    "Kurunegala": "North Western", "Jaffna": "Northern",
}
LIFESTYLE = ["No", "Occasional", "Yes"]
CHILDREN_PREF = ["Yes", "No", "Doesn't Matter"]
FAMILY_BACKGROUNDS = ["Conservative", "Moderate", "Liberal"]

# (first, last, gender M/F, dob, district, religion, caste, occupation, company,
#  income, qualification, body_type, skin_tone, smoking, drinking, nakatha,
#  family_background, hobbies[2])
PEOPLE = [
    ("Seya", "Perera", "F", datetime.date(1996, 3, 14), "Colombo", "Buddhist", "Govi", "Software Engineer", "99X Technology", 210000, "Bachelors", "Slim", "Fair", "No", "No", "Rohini", "Moderate", ["Reading", "Yoga"]),
    ("Nimal", "Fernando", "M", datetime.date(1990, 7, 2), "Colombo", "Catholic", "Karava", "Civil Engineer", "Maga Engineering", 240000, "Bachelors", "Athletic", "Fair", "No", "Occasional", "Berana", "Moderate", ["Hiking", "Photography"]),
    ("Dilani", "Jayasuriya", "F", datetime.date(1993, 11, 20), "Gampaha", "Buddhist", "Durava", "Doctor", "Asiri Hospitals", 350000, "Professional", "Average", "Brown", "No", "No", "Kethi", "Conservative", ["Reading", "Cooking"]),
    ("Kasun", "Wickramasinghe", "M", datetime.date(1988, 5, 9), "Kandy", "Buddhist", "Govi", "Businessman", "Self-employed", 400000, "Diploma", "Heavy", "Brown", "Occasional", "Yes", "Ada", "Liberal", ["Sports", "Gaming"]),
    ("Fathima", "Rizvi", "F", datetime.date(1995, 1, 30), "Colombo", "Muslim", "Any", "Pharmacist", "State Pharmaceuticals", 180000, "Bachelors", "Slim", "Fair", "No", "No", "Muwasira", "Conservative", ["Cooking", "Reading"]),
    ("Mohamed", "Rafeek", "M", datetime.date(1991, 9, 12), "Kalutara", "Muslim", "Any", "Accountant", "KPMG", 220000, "Professional", "Average", "Brown", "No", "No", "Aswida", "Conservative", ["Traveling", "Movies"]),
    ("Priya", "Selvarajah", "F", datetime.date(1994, 4, 18), "Jaffna", "Hindu", "Other", "Teacher", "Jaffna Central College", 120000, "Bachelors", "Slim", "Brown", "No", "No", "Pusha", "Conservative", ["Music", "Gardening"]),
    ("Kumaran", "Sivalingam", "M", datetime.date(1989, 12, 3), "Jaffna", "Hindu", "Other", "Bank Manager", "People's Bank", 260000, "Masters", "Average", "Brown", "No", "No", "Aslesha", "Moderate", ["Reading", "Sports"]),
    ("Anjali", "Gunasekara", "F", datetime.date(1997, 6, 25), "Galle", "Buddhist", "Salagama", "Graphic Designer", "Freelance", 150000, "Diploma", "Average", "Fair", "No", "Occasional", "Punasal", "Liberal", ["Photography", "Dancing"]),
    ("Ruwan", "Abeysekara", "M", datetime.date(1992, 2, 17), "Galle", "Buddhist", "Salagama", "Marine Engineer", "Colombo Dockyard", 280000, "Bachelors", "Athletic", "Brown", "No", "No", "Rohini", "Moderate", ["Swimming".lower().capitalize(), "Hiking"]),
    ("Nadeeka", "Ratnayake", "F", datetime.date(1998, 8, 8), "Matara", "Buddhist", "Govi", "Nurse", "Karapitiya Hospital", 130000, "Diploma", "Slim", "Fair", "No", "No", "Berana", "Conservative", ["Reading", "Yoga"]),
    ("Chamara", "Dissanayake", "M", datetime.date(1987, 10, 5), "Matara", "Buddhist", "Govi", "Lawyer", "Own Chambers", 320000, "Professional", "Average", "Brown", "No", "Occasional", "Kethi", "Moderate", ["Reading", "Traveling"]),
    ("Ishara", "Bandara", "F", datetime.date(1996, 5, 22), "Kandy", "Buddhist", "Govi", "Architect", "P&T Architects", 230000, "Bachelors", "Slim", "Fair", "No", "No", "Ada", "Liberal", ["Sketching".replace("Sketching", "Photography"), "Music"]),
    ("Suresh", "Kariyawasam", "M", datetime.date(1990, 3, 29), "Kurunegala", "Buddhist", "Govi", "Agricultural Officer", "Dept. of Agriculture", 160000, "Bachelors", "Average", "Brown", "No", "No", "Muwasira", "Conservative", ["Gardening", "Sports"]),
    ("Roshani", "Wijeratne", "F", datetime.date(1995, 9, 14), "Kurunegala", "Buddhist", "Govi", "Bank Officer", "Commercial Bank", 140000, "Bachelors", "Average", "Fair", "No", "No", "Aswida", "Moderate", ["Cooking", "Movies"]),
    ("Anton", "Croos", "M", datetime.date(1986, 1, 11), "Negombo", "Catholic", "Karava", "Fisheries Businessman", "Self-employed", 300000, "GCE A/L", "Heavy", "Brown", "Yes", "Yes", "Pusha", "Liberal", ["Sports", "Traveling"]),
    ("Melissa", "Fernando", "F", datetime.date(1993, 7, 7), "Negombo", "Catholic", "Karava", "Air Hostess", "SriLankan Airlines", 190000, "Diploma", "Slim", "Fair", "No", "Occasional", "Aslesha", "Liberal", ["Traveling", "Dancing"]),
    ("Nadun", "Peiris", "M", datetime.date(1994, 11, 2), "Colombo", "Buddhist", "Durava", "IT Consultant", "Virtusa", 270000, "Masters", "Athletic", "Fair", "No", "No", "Punasal", "Moderate", ["Gaming", "Reading"]),
    ("Sanduni", "Rajapaksha", "F", datetime.date(1999, 2, 28), "Colombo", "Buddhist", "Govi", "Marketing Executive", "Unilever", 175000, "Bachelors", "Slim", "Fair", "No", "No", "Rohini", "Moderate", ["Music", "Photography"]),
    ("Isuru", "Madushanka", "M", datetime.date(1991, 4, 16), "Gampaha", "Buddhist", "Govi", "Mechanical Engineer", "Brandix", 210000, "Bachelors", "Average", "Brown", "No", "No", "Berana", "Conservative", ["Hiking", "Gaming"]),
    ("Thilini", "Amarasinghe", "F", datetime.date(1992, 12, 19), "Gampaha", "Buddhist", "Karava", "Chartered Accountant", "Ernst & Young", 290000, "Professional", "Slim", "Fair", "No", "No", "Kethi", "Moderate", ["Reading", "Yoga"]),
    ("Ashan", "Weerasooriya", "M", datetime.date(1988, 8, 30), "Colombo", "Buddhist", "Govi", "Pilot", "SriLankan Airlines", 450000, "Professional", "Athletic", "Fair", "No", "Occasional", "Ada", "Liberal", ["Traveling", "Sports"]),
    ("Kavindi", "Herath", "F", datetime.date(1997, 10, 6), "Kandy", "Buddhist", "Govi", "Psychologist", "National Hospital", 160000, "Masters", "Average", "Fair", "No", "No", "Muwasira", "Moderate", ["Reading", "Music"]),
    ("Yasas", "Gunathilaka", "M", datetime.date(1993, 6, 24), "Kandy", "Buddhist", "Govi", "University Lecturer", "University of Peradeniya", 195000, "PhD", "Average", "Brown", "No", "No", "Aswida", "Conservative", ["Reading", "Gardening"]),
    ("Hasini", "Karunathilake", "F", datetime.date(1996, 1, 9), "Galle", "Buddhist", "Salagama", "Fashion Designer", "Freelance", 145000, "Diploma", "Slim", "Fair", "No", "No", "Pusha", "Liberal", ["Dancing", "Photography"]),
    ("Damith", "Rodrigo", "M", datetime.date(1989, 5, 27), "Kalutara", "Catholic", "Rada", "Hotelier", "Cinnamon Hotels", 250000, "Bachelors", "Average", "Brown", "Occasional", "Occasional", "Aslesha", "Liberal", ["Traveling", "Movies"]),
    ("Sachini", "Liyanage", "F", datetime.date(1998, 3, 3), "Kalutara", "Buddhist", "Govi", "HR Executive", "MAS Holdings", 155000, "Bachelors", "Slim", "Fair", "No", "No", "Punasal", "Moderate", ["Cooking", "Reading"]),
    ("Vishwa", "Ekanayake", "M", datetime.date(1985, 9, 15), "Matara", "Buddhist", "Govi", "Surgeon", "Teaching Hospital Karapitiya", 500000, "Professional", "Athletic", "Brown", "No", "No", "Rohini", "Conservative", ["Sports", "Reading"]),
    ("Nethmi", "Senanayake", "F", datetime.date(1999, 11, 11), "Matara", "Buddhist", "Govi", "Journalist", "Daily Mirror", 130000, "Bachelors", "Average", "Fair", "No", "No", "Berana", "Moderate", ["Reading", "Photography"]),
    ("Roshan", "Jayakody", "M", datetime.date(1987, 2, 21), "Jaffna", "Hindu", "Other", "Businessman", "Self-employed", 310000, "GCE A/L", "Heavy", "Brown", "Yes", "No", "Kethi", "Liberal", ["Sports", "Traveling"]),
    ("Vani", "Thevarajah", "F", datetime.date(1994, 7, 19), "Jaffna", "Hindu", "Other", "Bank Officer", "HNB", 150000, "Bachelors", "Slim", "Brown", "No", "No", "Ada", "Conservative", ["Music", "Cooking"]),
    ("Ahamed", "Nizam", "M", datetime.date(1990, 10, 8), "Colombo", "Muslim", "Any", "Import/Export Businessman", "Self-employed", 350000, "Diploma", "Average", "Brown", "No", "No", "Muwasira", "Moderate", ["Traveling", "Sports"]),
    ("Rukshana", "Hameed", "F", datetime.date(1995, 4, 4), "Colombo", "Muslim", "Any", "School Teacher", "Zahira College", 110000, "Bachelors", "Average", "Fair", "No", "No", "Aswida", "Conservative", ["Cooking", "Reading"]),
    ("Buddhika", "Manamperi", "M", datetime.date(1992, 8, 13), "Kurunegala", "Buddhist", "Govi", "Veterinary Surgeon", "Dept. of Animal Production", 200000, "Bachelors", "Average", "Brown", "No", "No", "Pusha", "Moderate", ["Gardening", "Sports"]),
    ("Iresha", "Kulathunga", "F", datetime.date(1997, 12, 26), "Kurunegala", "Buddhist", "Govi", "Software QA Engineer", "IFS", 165000, "Bachelors", "Slim", "Fair", "No", "No", "Aslesha", "Moderate", ["Gaming", "Reading"]),
    ("Manoj", "Dahanayake", "M", datetime.date(1986, 6, 6), "Negombo", "Catholic", "Karava", "Ship Captain", "Merchant Navy", 400000, "Professional", "Athletic", "Brown", "No", "Occasional", "Punasal", "Liberal", ["Traveling", "Sports"]),
    ("Michelle", "Perera", "F", datetime.date(1993, 3, 31), "Negombo", "Catholic", "Karava", "Interior Designer", "Freelance", 170000, "Diploma", "Slim", "Fair", "No", "Occasional", "Rohini", "Liberal", ["Photography", "Dancing"]),
    ("Sampath", "Wickramaratne", "M", datetime.date(1991, 1, 23), "Galle", "Buddhist", "Durava", "Fisheries Officer", "Dept. of Fisheries", 145000, "Bachelors", "Average", "Brown", "No", "No", "Berana", "Conservative", ["Sports", "Gardening"]),
    ("Piumi", "Athukorala", "F", datetime.date(1998, 5, 17), "Galle", "Buddhist", "Durava", "Content Writer", "Freelance", 100000, "Bachelors", "Slim", "Fair", "No", "No", "Kethi", "Moderate", ["Reading", "Music"]),
    ("Charith", "Munasinghe", "M", datetime.date(1994, 9, 9), "Colombo", "Buddhist", "Karava", "Data Analyst", "WSO2", 200000, "Bachelors", "Average", "Fair", "No", "No", "Ada", "Moderate", ["Gaming", "Movies"]),
    ("Sadeepa", "Wanigasekara", "F", datetime.date(1996, 11, 2), "Colombo", "Buddhist", "Karava", "Financial Analyst", "John Keells", 215000, "Masters", "Slim", "Fair", "No", "No", "Muwasira", "Moderate", ["Reading", "Yoga"]),
    ("Lakshan", "Wimalasena", "M", datetime.date(1989, 4, 25), "Gampaha", "Buddhist", "Govi", "Police Officer", "Sri Lanka Police", 130000, "GCE A/L", "Athletic", "Brown", "No", "No", "Aswida", "Conservative", ["Sports", "Hiking"]),
    ("Oshadi", "Gamage", "F", datetime.date(1995, 8, 21), "Gampaha", "Buddhist", "Govi", "Air Traffic Controller", "Airport & Aviation Services", 240000, "Bachelors", "Average", "Fair", "No", "No", "Pusha", "Moderate", ["Music", "Traveling"]),
    ("Nuwan", "Chandrasiri", "M", datetime.date(1988, 12, 14), "Kandy", "Buddhist", "Govi", "School Principal", "Trinity College", 175000, "Masters", "Average", "Brown", "No", "No", "Aslesha", "Conservative", ["Reading", "Gardening"]),
    ("Tharushi", "Rambukwella", "F", datetime.date(1997, 2, 7), "Kandy", "Buddhist", "Govi", "Dentist", "General Hospital Kandy", 280000, "Professional", "Slim", "Fair", "No", "No", "Punasal", "Conservative", ["Reading", "Cooking"]),
    ("Prasanna", "Alwis", "M", datetime.date(1990, 7, 30), "Matara", "Buddhist", "Rada", "Electrical Engineer", "CEB", 210000, "Bachelors", "Average", "Brown", "No", "No", "Rohini", "Moderate", ["Sports", "Gaming"]),
    ("Dulanjali", "Gooneratne", "F", datetime.date(1994, 6, 12), "Matara", "Buddhist", "Rada", "Speech Therapist", "Lady Ridgeway Hospital", 155000, "Bachelors", "Average", "Fair", "No", "No", "Berana", "Moderate", ["Yoga", "Reading"]),
    ("Farhan", "Careem", "M", datetime.date(1992, 5, 5), "Kalutara", "Muslim", "Any", "Restaurant Owner", "Self-employed", 260000, "Diploma", "Heavy", "Brown", "No", "No", "Kethi", "Liberal", ["Cooking", "Traveling"]),
    ("Shifana", "Hussain", "F", datetime.date(1996, 9, 27), "Kalutara", "Muslim", "Any", "Optometrist", "Vision Care", 135000, "Bachelors", "Slim", "Fair", "No", "No", "Ada", "Conservative", ["Reading", "Music"]),
    ("Gayan", "Vithanage", "M", datetime.date(1987, 3, 18), "Colombo", "Buddhist", "Govi", "Investment Banker", "Standard Chartered", 380000, "Masters", "Athletic", "Fair", "No", "Occasional", "Muwasira", "Liberal", ["Sports", "Traveling"]),
    ("Ama", "Rajaguru", "F", datetime.date(1993, 10, 15), "Colombo", "Hindu", "Other", "Corporate Lawyer", "Nithya Partners", 300000, "Professional", "Slim", "Brown", "No", "No", "Aswida", "Moderate", ["Reading", "Yoga"]),
]


class Command(BaseCommand):
    help = "Seed ~50 realistic matchmaking users covering a wide spread of preferences so every filter combination has at least one match."

    def handle(self, *args, **options):
        with transaction.atomic():
            self.stdout.write(self.style.MIGRATE_HEADING("Seeding matchmaking demo users..."))
            created_creds = []

            for idx, (first, last, gender, dob, district, religion, caste, occ, company,
                      income, qual, body_type, skin_tone, smoking, drinking, nakatha,
                      family_bg, hobbies) in enumerate(PEOPLE, start=1):

                base_local = f"{first.lower()}{last.lower()[:1]}"
                local = base_local
                email = f"{local}@gmail.com"
                # de-dup local part deterministically if two people would
                # otherwise share the same generated address
                suffix = 1
                while User.objects.filter(email=email).exclude(first_name=first, last_name=last).exists():
                    suffix += 1
                    local = f"{base_local}{suffix}"
                    email = f"{local}@gmail.com"

                user, created = get_or_create_user(
                    email, first_name=first, last_name=last,
                    phone=f"07{(idx % 9) + 1}{1000000 + idx * 37 % 9000000:07d}",
                    role='seeker', service_mode='matchmaking', date_of_birth=dob,
                )

                bride_or_groom = 'G' if gender == 'M' else 'B'
                province = DISTRICT_PROVINCE.get(district, "Western")
                age = age_from_dob(dob)

                personal_info, _ = MMPersonalInfo.objects.update_or_create(
                    nic=make_nic(dob, gender, idx),
                    defaults=dict(
                        email=email, preferred_name=first, gender=gender,
                        bride_or_groom=bride_or_groom, date_of_birth=dob, age=age,
                        whatsapp=user.phone, address=f"No. {10 + idx}, Temple Road, {district}",
                        province=province, district=district, city=district,
                        height=178 if gender == 'M' else 162, weight=74 if gender == 'M' else 55,
                        body_type=body_type, skin_tone=skin_tone,
                        highest_qualifications=[qual], occupation=f"{occ} at {company}",
                        monthly_income=Decimal(income), religion=religion, caste=caste,
                        horoscope_available=True, birth_time="06:45 AM", birth_place=district,
                        smoking=smoking, drinking=drinking,
                        hobbies=hobbies,
                        family_background=family_bg,
                        family_income=Decimal(income) * Decimal("1.8"),
                    )
                )

                # Spread partner-preference breadth across the pool so that
                # every religion/caste/district/lifestyle combination a real
                # user might pick is accepted by at least a few seeded people.
                pref_religions = [religion] if idx % 3 == 0 else RELIGIONS
                pref_castes = [caste] if idx % 4 == 0 else CASTES
                pref_districts = [district] if idx % 5 == 0 else DISTRICTS
                smoking_ok = ["No"] if idx % 2 == 0 else LIFESTYLE
                drinking_ok = ["No", "Occasional"] if idx % 2 == 0 else LIFESTYLE
                children_pref = CHILDREN_PREF[idx % 3]

                MMPartnerPreference.objects.update_or_create(
                    personal_info=personal_info,
                    defaults=dict(
                        min_age=max(18, age - 7), max_age=age + 7,
                        min_height=150, max_height=195,
                        min_income=0,
                        preferred_religions=pref_religions, preferred_castes=pref_castes,
                        preferred_districts=pref_districts,
                        preferred_educations=[], preferred_occupations=[],
                        preferred_family_backgrounds=FAMILY_BACKGROUNDS,
                        preferred_hobbies=[],
                        smoking_acceptable=smoking_ok, drinking_acceptable=drinking_ok,
                        accepts_children=children_pref, horoscope_required=False,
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
                        parsed_data={"nakatha": nakatha, "planet": "Moon"},
                        status='pending',
                    )
                )

                created_creds.append((email, DEMO_PASSWORD, first, last, gender))
                self.stdout.write(f"  {'M' if gender == 'M' else 'F'} #{idx}: {email} ({'new' if created else 'existing'})")

        self.stdout.write(self.style.SUCCESS(f"\nDone. {len(created_creds)} matchmaking users ready."))
        self.stdout.write("email,password,first_name,last_name,gender")
        for email, password, first, last, gender in created_creds:
            self.stdout.write(f"{email},{password},{first},{last},{gender}")
