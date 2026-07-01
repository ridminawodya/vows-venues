import os
import django
import datetime
from PIL import Image, ImageDraw, ImageFont

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vows_venues_backend.settings')
django.setup()

from django.contrib.auth import get_user_model
from users.models import UserProfile, FamilyDetails, ReligiousDetails, LifestyleDetails, PartnerPreferences, UserPhoto, Interaction
from algorithm_engine.models import MatchScore, SurveyWeight
from messaging.models import Conversation, Message
from notifications_app.models import Notification

User = get_user_model()

def create_mock_avatar(name, color):
    # Ensure media directory exists
    os.makedirs('media/profile_photos', exist_ok=True)
    img = Image.new('RGB', (250, 250), color=color)
    draw = ImageDraw.Draw(img)
    # Draw simple design/monogram
    draw.ellipse([50, 50, 200, 200], fill=None, outline="white", width=4)
    # Draw text in the middle
    initials = "".join([part[0] for part in name.split()]).upper()
    # Simple text drawing
    draw.text((100, 105), initials, fill="white")
    
    path = f'media/profile_photos/{name.lower().replace(" ", "_")}.png'
    img.save(path)
    return f'profile_photos/{name.lower().replace(" ", "_")}.png'

def seed_data():
    print("Clearing old database tables...")
    Notification.objects.all().delete()
    Message.objects.all().delete()
    Conversation.objects.all().delete()
    MatchScore.objects.all().delete()
    Interaction.objects.all().delete()
    UserPhoto.objects.all().delete()
    
    # We can keep admin or others but let's delete seeded users to avoid email collisions
    emails_to_seed = [
        'priya@vowsandvenues.lk',
        'arjun@vowsandvenues.lk',
        'sanduni@vowsandvenues.lk',
        'roshan@vowsandvenues.lk',
        'dilini@vowsandvenues.lk',
        'jeremy@vowsandvenues.lk',
        'admin@vowsandvenues.lk',
    ]
    User.objects.filter(email__in=emails_to_seed).delete()

    print("Seeding survey weights defaults...")
    SurveyWeight.objects.all().delete()
    defaults = SurveyWeight.get_weights()
    labels = {
        'religion': 'Religion', 'caste': 'Caste', 'education': 'Education',
        'location': 'Location / Distance', 'family_background': 'Family Background',
        'horoscope': 'Horoscope', 'lifestyle': 'Lifestyle / Hobbies',
        'career': 'Career / Income', 'age': 'Age', 'height': 'Height',
        'personality': 'Personality', 'migration': 'Migration Preference',
    }
    for factor, weight in defaults.items():
        SurveyWeight.objects.create(factor=factor, weight=weight, label=labels.get(factor, factor))

    print("Creating personas...")

    personas = [
        {
            'email': 'priya@vowsandvenues.lk',
            'username': 'priya_silva',
            'first_name': 'Priya',
            'last_name': 'Silva',
            'is_staff': False,
            'color': '#E06666',  # Rose
            'profile': {
                'gender': 'Female',
                'date_of_birth': datetime.date(2001, 5, 15), # Age 25
                'height': 163,
                'bio': 'Data science specialist, classical dancer, and cat enthusiast. Valuing intelligence, loyalty, and deep conversations.',
                'district': 'Colombo',
                'province': 'Western',
                'religion': 'Hindu',
                'caste': 'Govigama',
                'denomination': 'N/A',
                'education': "Master's",
                'profession': 'AI Specialist',
                'employer': 'Tech Lanka Corp',
                'income_range': '200k+',
                'migration_intent': 'Open to Migration',
                'personality_tags': ['Analytical', 'Creative', 'Introverted', 'Compassionate'],
            },
            'family': {
                'family_type': 'Nuclear',
                'family_status': 'Upper Middle Class',
                'father_occupation': 'Retired Engineer',
                'mother_occupation': 'Homemaker',
                'siblings_count': 1,
                'family_values': 'Moderate',
                'about_family': 'Highly supportive, education-oriented family residing in Colombo.',
            },
            'religion': {
                'nakshatra': 'Revati',
                'rasi': 'Meena',
                'lagnam': 'Kataka',
                'kuja_dosha': 'No',
                'horoscope_matching_enabled': True,
            },
            'lifestyle': {
                'hobbies': ['Dancing', 'Reading', 'Blogging'],
                'diet': 'Vegetarian',
                'smoking': 'Never',
                'drinking': 'Socially',
                'exercise_freq': 'Weekly',
                'travel_freq': 'Frequently',
                'pets': True,
            },
            'preferences': {
                'min_age': 26, 'max_age': 33,
                'min_height': 165, 'max_height': 185,
                'preferred_religions': ['Hindu', 'Buddhist'],
                'preferred_castes': ['Govigama', 'Vellalar'],
                'preferred_districts': ['Colombo', 'Kandy'],
                'preferred_education': "Bachelor's",
                'preferred_income': '100k-200k',
                'preferred_diet': ['Vegetarian', 'Non-Vegetarian'],
                'migration_preference': 'Open to Migration',
            }
        },
        {
            'email': 'arjun@vowsandvenues.lk',
            'username': 'arjun_kumar',
            'first_name': 'Arjun',
            'last_name': 'Kumar',
            'is_staff': False,
            'color': '#4A90E2',  # Blue
            'profile': {
                'gender': 'Male',
                'date_of_birth': datetime.date(1997, 3, 22), # Age 29
                'height': 178,
                'bio': 'Reserved research scientist studying astrophysics. Classical violinist, chess lover, and stargazer.',
                'district': 'Jaffna',
                'province': 'Northern',
                'religion': 'Hindu',
                'caste': 'Vellalar',
                'denomination': 'N/A',
                'education': 'PhD',
                'profession': 'Research Scientist',
                'employer': 'National Observatory',
                'income_range': '200k+',
                'migration_intent': 'Sri Lanka Only',
                'personality_tags': ['Intellectual', 'Calm', 'Observant', 'Logical'],
            },
            'family': {
                'family_type': 'Extended',
                'family_status': 'Middle Class',
                'father_occupation': 'University Professor',
                'mother_occupation': 'High School Teacher',
                'siblings_count': 2,
                'family_values': 'Traditional',
                'about_family': 'Traditional Hindu family valuing education, research, and musical heritage.',
            },
            'religion': {
                'nakshatra': 'Aswini',
                'rasi': 'Mesha',
                'lagnam': 'Kataka',
                'kuja_dosha': 'No',
                'horoscope_matching_enabled': True,
            },
            'lifestyle': {
                'hobbies': ['Violin', 'Chess', 'Astronomy'],
                'diet': 'Non-Vegetarian',
                'smoking': 'Never',
                'drinking': 'Never',
                'exercise_freq': 'Daily',
                'travel_freq': 'Rarely',
                'pets': False,
            },
            'preferences': {
                'min_age': 23, 'max_age': 30,
                'min_height': 155, 'max_height': 175,
                'preferred_religions': ['Hindu'],
                'preferred_castes': ['Vellalar'],
                'preferred_districts': ['Jaffna', 'Colombo'],
                'preferred_education': "Bachelor's",
                'preferred_income': '60k-100k',
                'preferred_diet': ['Vegetarian', 'Non-Vegetarian'],
                'migration_preference': 'Sri Lanka Only',
            }
        },
        {
            'email': 'sanduni@vowsandvenues.lk',
            'username': 'sanduni_p',
            'first_name': 'Sanduni',
            'last_name': 'Perera',
            'is_staff': False,
            'color': '#F5A623',  # Gold/Orange
            'profile': {
                'gender': 'Female',
                'date_of_birth': datetime.date(1998, 8, 10), # Age 28
                'height': 167,
                'bio': 'Pediatrician dedicated to children care. Passionate photographer, baker, and yogi.',
                'district': 'Kandy',
                'province': 'Central',
                'religion': 'Buddhist',
                'caste': 'Govigama',
                'denomination': 'N/A',
                'education': "Bachelor's",
                'profession': 'Pediatrician',
                'employer': 'Kandy General Hospital',
                'income_range': '200k+',
                'migration_intent': 'Open to Migration',
                'personality_tags': ['Empathetic', 'Cheerful', 'Active', 'Organized'],
            },
            'family': {
                'family_type': 'Nuclear',
                'family_status': 'Upper Middle Class',
                'father_occupation': 'Doctor',
                'mother_occupation': 'Attorney',
                'siblings_count': 0,
                'family_values': 'Liberal',
                'about_family': 'Highly professional family residing in Kandy town center.',
            },
            'religion': {
                'nakshatra': 'Hasta',
                'rasi': 'Kanya',
                'lagnam': 'Simha',
                'kuja_dosha': 'No',
                'horoscope_matching_enabled': True,
            },
            'lifestyle': {
                'hobbies': ['Baking', 'Yoga', 'Photography'],
                'diet': 'Non-Vegetarian',
                'smoking': 'Never',
                'drinking': 'Socially',
                'exercise_freq': 'Weekly',
                'travel_freq': 'Frequently',
                'pets': True,
            },
            'preferences': {
                'min_age': 27, 'max_age': 35,
                'min_height': 170, 'max_height': 190,
                'preferred_religions': ['Buddhist', 'Christian'],
                'preferred_castes': ['Govigama'],
                'preferred_districts': ['Kandy', 'Colombo'],
                'preferred_education': "Bachelor's",
                'preferred_income': '100k-200k',
                'preferred_diet': ['Non-Vegetarian'],
                'migration_preference': 'Open to Migration',
            }
        },
        {
            'email': 'roshan@vowsandvenues.lk',
            'username': 'roshan_silva',
            'first_name': 'Roshan',
            'last_name': 'Silva',
            'is_staff': False,
            'color': '#50E3C2',  # Teal
            'profile': {
                'gender': 'Male',
                'date_of_birth': datetime.date(1995, 11, 4), # Age 31
                'height': 180,
                'bio': 'Investment banker working in Colombo. Fitness enthusiast, travel lover, and occasional chef.',
                'district': 'Colombo',
                'province': 'Western',
                'religion': 'Buddhist',
                'caste': 'Govigama',
                'denomination': 'N/A',
                'education': "Master's",
                'profession': 'Investment Banker',
                'employer': 'Lanka Finance Group',
                'income_range': '200k+',
                'migration_intent': 'Open to Migration',
                'personality_tags': ['Extroverted', 'Charismatic', 'Ambitious', 'Active'],
            },
            'family': {
                'family_type': 'Joint',
                'family_status': 'Affluent',
                'father_occupation': 'Business Owner',
                'mother_occupation': 'Company Director',
                'siblings_count': 1,
                'family_values': 'Moderate',
                'about_family': 'Reputable business-owning family established in Colombo 07.',
            },
            'religion': {
                'nakshatra': 'Rohini',
                'rasi': 'Vrishabha',
                'lagnam': 'Vrishabha',
                'kuja_dosha': 'No',
                'horoscope_matching_enabled': True,
            },
            'lifestyle': {
                'hobbies': ['Fitness', 'Traveling', 'Cooking'],
                'diet': 'Non-Vegetarian',
                'smoking': 'Occasionally',
                'drinking': 'Socially',
                'exercise_freq': 'Daily',
                'travel_freq': 'Frequently',
                'pets': True,
            },
            'preferences': {
                'min_age': 25, 'max_age': 32,
                'min_height': 160, 'max_height': 175,
                'preferred_religions': ['Buddhist'],
                'preferred_castes': ['Govigama'],
                'preferred_districts': ['Colombo', 'Kandy'],
                'preferred_education': "Bachelor's",
                'preferred_income': '100k-200k',
                'preferred_diet': ['Non-Vegetarian'],
                'migration_preference': 'Open to Migration',
            }
        },
        {
            'email': 'dilini@vowsandvenues.lk',
            'username': 'dilini_fernando',
            'first_name': 'Dilini',
            'last_name': 'Fernando',
            'is_staff': False,
            'color': '#BD10E0',  # Purple
            'profile': {
                'gender': 'Female',
                'date_of_birth': datetime.date(2002, 12, 1), # Age 24
                'height': 158,
                'bio': 'Creative interior designer passionate about beach cleanups, ocean surfing, and vegan baking.',
                'district': 'Galle',
                'province': 'Southern',
                'religion': 'Christian',
                'caste': 'Karava',
                'denomination': 'Methodist',
                'education': "Bachelor's",
                'profession': 'Interior Designer',
                'employer': 'Studio Galle',
                'income_range': '100k-200k',
                'migration_intent': 'Open to Migration',
                'personality_tags': ['Artistic', 'Outgoing', 'Eco-friendly', 'Compassionate'],
            },
            'family': {
                'family_type': 'Nuclear',
                'family_status': 'Middle Class',
                'father_occupation': 'Senior Accountant',
                'mother_occupation': 'School Teacher',
                'siblings_count': 3,
                'family_values': 'Moderate',
                'about_family': 'Close-knit Methodist family residing in historical Galle Fort area.',
            },
            'religion': {
                'nakshatra': 'Chitra',
                'rasi': 'Kanya',
                'lagnam': 'Tula',
                'kuja_dosha': 'No',
                'horoscope_matching_enabled': False,
            },
            'lifestyle': {
                'hobbies': ['Surfing', 'Baking', 'Volunteering'],
                'diet': 'Vegan',
                'smoking': 'Never',
                'drinking': 'Socially',
                'exercise_freq': 'Weekly',
                'travel_freq': 'Sometimes',
                'pets': True,
            },
            'preferences': {
                'min_age': 23, 'max_age': 29,
                'min_height': 165, 'max_height': 180,
                'preferred_religions': ['Christian', 'Buddhist'],
                'preferred_castes': ['Karava'],
                'preferred_districts': ['Galle', 'Colombo'],
                'preferred_education': "Bachelor's",
                'preferred_income': '60k-100k',
                'preferred_diet': ['Vegan', 'Vegetarian'],
                'migration_preference': 'Open to Migration',
            }
        },
        {
            'email': 'jeremy@vowsandvenues.lk',
            'username': 'jeremy_alwis',
            'first_name': 'Jeremy',
            'last_name': 'Alwis',
            'is_staff': False,
            'color': '#B8E986',  # Lime Green
            'profile': {
                'gender': 'Male',
                'date_of_birth': datetime.date(2000, 1, 15), # Age 26
                'height': 172,
                'bio': 'Free-spirited creative director. Loving photography, beach surfing, and live indie music.',
                'district': 'Galle',
                'province': 'Southern',
                'religion': 'Christian',
                'caste': 'Karava',
                'denomination': 'Catholic',
                'education': "Bachelor's",
                'profession': 'Creative Director',
                'employer': 'Wave Media Group',
                'income_range': '100k-200k',
                'migration_intent': 'Open to Migration',
                'personality_tags': ['Creative', 'Artistic', 'Spontaneous', 'Friendly'],
            },
            'family': {
                'family_type': 'Nuclear',
                'family_status': 'Middle Class',
                'father_occupation': 'Independent Artist',
                'mother_occupation': 'Graphic Designer',
                'siblings_count': 1,
                'family_values': 'Liberal',
                'about_family': 'Artistic and liberal family living in Southern coast of Galle.',
            },
            'religion': {
                'nakshatra': 'Swati',
                'rasi': 'Tula',
                'lagnam': 'Tula',
                'kuja_dosha': 'No',
                'horoscope_matching_enabled': False,
            },
            'lifestyle': {
                'hobbies': ['Photography', 'Surfing', 'Music'],
                'diet': 'Non-Vegetarian',
                'smoking': 'Never',
                'drinking': 'Socially',
                'exercise_freq': 'Weekly',
                'travel_freq': 'Frequently',
                'pets': True,
            },
            'preferences': {
                'min_age': 21, 'max_age': 28,
                'min_height': 150, 'max_height': 170,
                'preferred_religions': ['Christian'],
                'preferred_castes': ['Karava'],
                'preferred_districts': ['Galle', 'Colombo'],
                'preferred_education': "Bachelor's",
                'preferred_income': '60k-100k',
                'preferred_diet': ['Non-Vegetarian', 'Vegan'],
                'migration_preference': 'Open to Migration',
            }
        }
    ]

    for p in personas:
        user = User.objects.create_user(
            email=p['email'],
            username=p['username'],
            password='Password123!',
            is_staff=p['is_staff'],
            is_admin_approved=True,
            email_verified=True,
        )
        
        # Signals automatically create UserProfile, FamilyDetails, ReligiousDetails, LifestyleDetails, PartnerPreferences.
        # Fetch and update them:
        profile = user.profile
        for key, val in p['profile'].items():
            setattr(profile, key, val)
        profile.first_name = p['first_name']
        profile.last_name = p['last_name']
        profile.save()

        family = user.family_details
        for key, val in p['family'].items():
            setattr(family, key, val)
        family.save()

        religion = user.religious_details
        for key, val in p['religion'].items():
            setattr(religion, key, val)
        religion.save()

        lifestyle = user.lifestyle_details
        for key, val in p['lifestyle'].items():
            setattr(lifestyle, key, val)
        lifestyle.save()

        preferences = user.partner_preferences
        for key, val in p['preferences'].items():
            setattr(preferences, key, val)
        preferences.save()

        # Generate avatar image
        image_path = create_mock_avatar(f"{p['first_name']} {p['last_name']}", p['color'])
        UserPhoto.objects.create(
            user=user,
            image=image_path,
            is_primary=True,
            order=0
        )

        print(f"Seeded Seeker: {user.email}")

    # Seed Admin User
    admin = User.objects.create_superuser(
        email='admin@vowsandvenues.lk',
        username='admin',
        password='Password123!',
        is_staff=True,
        is_superuser=True,
        is_admin_approved=True,
        email_verified=True,
    )
    admin.profile.first_name = "Platform"
    admin.profile.last_name = "Admin"
    admin.profile.save()
    
    # Generate admin avatar
    image_path = create_mock_avatar("Platform Admin", "#800020")
    UserPhoto.objects.create(
        user=admin,
        image=image_path,
        is_primary=True,
        order=0
    )
    print("Seeded Admin User successfully!")

if __name__ == '__main__':
    seed_data()
