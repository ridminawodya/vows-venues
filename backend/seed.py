import os
import django
import datetime

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vows_venues_backend.settings')
django.setup()

from matchmaking.models import SeekerProfile, HardConstraints, SoftConstraints, HoroscopeDetails, MatchResult

def seed_data():
    print("Clearing old data...")
    MatchResult.objects.all().delete()
    HoroscopeDetails.objects.all().delete()
    SoftConstraints.objects.all().delete()
    HardConstraints.objects.all().delete()
    SeekerProfile.objects.all().delete()

    print("Creating mock profiles...")
    
    # Mock data definitions
    profiles_data = [
        # MALES
        {
            'gender': 'Male',
            'birth_year': 1998, # Age 28
            'height': 176,
            'education': "Bachelor's in Engineering",
            'profession': "Software Engineer",
            'location': "Colombo",
            'religion': "Hindu",
            'caste': "Govigama",
            'bio': "I value tradition but keep a modern outlook. Passionate about coding and hiking.",
            'rasi': "Mesha", 'nakshatra': "Aswini", 'lagnam': "Mesha",
            'hard': {
                'min_age': 22, 'max_age': 30,
                'religions': ["Hindu", "Christian"],
                'locations': ["Colombo", "Kandy"],
                'min_height': 155, 'max_height': 175
            },
            'soft': {
                'preferred_religions': ["Hindu"], 'religion_weight': 4,
                'preferred_locations': ["Colombo"], 'location_weight': 5,
                'preferred_educations': ["Bachelor's", "Master's"], 'education_weight': 3,
                'preferred_professions': ["Doctor", "Teacher", "Engineer"], 'profession_weight': 3,
                'preferred_min_height': 160, 'preferred_max_height': 170, 'height_weight': 2
            }
        },
        {
            'gender': 'Male',
            'birth_year': 1995, # Age 31
            'height': 180,
            'education': "Master's in Business (MBA)",
            'profession': "Investment Banker",
            'location': "Kandy",
            'religion': "Buddhist",
            'caste': "Govigama",
            'bio': "Self-made professional. Enjoy traveling, cooking, and reading ancient history.",
            'rasi': "Vrishabha", 'nakshatra': "Rohini", 'lagnam': "Vrishabha",
            'hard': {
                'min_age': 25, 'max_age': 32,
                'religions': ["Buddhist"],
                'locations': ["Kandy", "Colombo"],
                'min_height': 160, 'max_height': 180
            },
            'soft': {
                'preferred_religions': ["Buddhist"], 'religion_weight': 5,
                'preferred_locations': ["Kandy"], 'location_weight': 4,
                'preferred_educations': ["Bachelor's", "Master's"], 'education_weight': 4,
                'preferred_professions': ["Business", "Finance", "Doctor"], 'profession_weight': 4,
                'preferred_min_height': 165, 'preferred_max_height': 175, 'height_weight': 3
            }
        },
        {
            'gender': 'Male',
            'birth_year': 2000, # Age 26
            'height': 172,
            'education': "Bachelor's in Design",
            'profession': "Creative Director",
            'location': "Galle",
            'religion': "Christian",
            'caste': "Karava",
            'bio': "Artist at heart, love painting, surfing, and listening to indie music. Seeking a creative soul.",
            'rasi': "Tula", 'nakshatra': "Swati", 'lagnam': "Tula",
            'hard': {
                'min_age': 21, 'max_age': 28,
                'religions': ["Christian", "Buddhist"],
                'locations': ["Galle", "Colombo"],
                'min_height': 150, 'max_height': 170
            },
            'soft': {
                'preferred_religions': ["Christian"], 'religion_weight': 3,
                'preferred_locations': ["Galle", "Colombo"], 'location_weight': 4,
                'preferred_educations': ["Bachelor's"], 'education_weight': 2,
                'preferred_professions': ["Designer", "Architect", "Artist", "Writer"], 'profession_weight': 5,
                'preferred_min_height': 155, 'preferred_max_height': 165, 'height_weight': 3
            }
        },
        {
            'gender': 'Male',
            'birth_year': 1997, # Age 29
            'height': 178,
            'education': "Doctorate (PhD)",
            'profession': "Research Scientist",
            'location': "Jaffna",
            'religion': "Hindu",
            'caste': "Vellalar",
            'bio': "Reserved, intellectual, academician. Love chess, astrophysics, and classical music.",
            'rasi': "Vrischika", 'nakshatra': "Anuradha", 'lagnam': "Kataka",
            'hard': {
                'min_age': 23, 'max_age': 30,
                'religions': ["Hindu"],
                'locations': ["Jaffna", "Colombo"],
                'min_height': 155, 'max_height': 175
            },
            'soft': {
                'preferred_religions': ["Hindu"], 'religion_weight': 5,
                'preferred_locations': ["Jaffna"], 'location_weight': 3,
                'preferred_educations': ["Master's", "PhD"], 'education_weight': 5,
                'preferred_professions': ["Professor", "Researcher", "Doctor"], 'profession_weight': 4,
                'preferred_min_height': 160, 'preferred_max_height': 170, 'height_weight': 2
            }
        },
        {
            'gender': 'Male',
            'birth_year': 1992, # Age 34
            'height': 182,
            'education': "Bachelor's in Law",
            'profession': "Attorney",
            'location': "Colombo",
            'religion': "Muslim",
            'caste': "N/A",
            'bio': "Corporate lawyer, avid golfer, pet lover. Looking for an educated partner.",
            'rasi': "Mesha", 'nakshatra': "Krittika", 'lagnam': "Dhanu",
            'hard': {
                'min_age': 25, 'max_age': 33,
                'religions': ["Muslim"],
                'locations': ["Colombo"],
                'min_height': 160, 'max_height': 180
            },
            'soft': {
                'preferred_religions': ["Muslim"], 'religion_weight': 5,
                'preferred_locations': ["Colombo"], 'location_weight': 4,
                'preferred_educations': ["Bachelor's", "Master's"], 'education_weight': 4,
                'preferred_professions': ["Lawyer", "Corporate", "Doctor"], 'profession_weight': 3,
                'preferred_min_height': 165, 'preferred_max_height': 175, 'height_weight': 2
            }
        },

        # FEMALES
        {
            'gender': 'Female',
            'birth_year': 2001, # Age 25
            'height': 163,
            'education': "Master's in Data Science",
            'profession': "AI Specialist",
            'location': "Colombo",
            'religion': "Hindu",
            'caste': "Govigama",
            'bio': "Enthusiastic tech geek, cat mom, classical dancer. Looking for my best friend.",
            'rasi': "Meena", 'nakshatra': "Revati", 'lagnam': "Kataka",
            'hard': {
                'min_age': 25, 'max_age': 33,
                'religions': ["Hindu"],
                'locations': ["Colombo"],
                'min_height': 170, 'max_height': 185
            },
            'soft': {
                'preferred_religions': ["Hindu"], 'religion_weight': 5,
                'preferred_locations': ["Colombo"], 'location_weight': 4,
                'preferred_educations': ["Master's", "PhD"], 'education_weight': 3,
                'preferred_professions': ["Software Engineer", "AI Specialist", "Researcher"], 'profession_weight': 4,
                'preferred_min_height': 172, 'preferred_max_height': 180, 'height_weight': 3
            }
        },
        {
            'gender': 'Female',
            'birth_year': 1998, # Age 28
            'height': 167,
            'education': "Doctor of Medicine (MD)",
            'profession': "Pediatrician",
            'location': "Kandy",
            'religion': "Buddhist",
            'caste': "Govigama",
            'bio': "Simple, compassionate, medical practitioner. Love gardening and listening to podcasts.",
            'rasi': "Kanya", 'nakshatra': "Hasta", 'lagnam': "Simha",
            'hard': {
                'min_age': 27, 'max_age': 34,
                'religions': ["Buddhist"],
                'locations': ["Kandy", "Colombo"],
                'min_height': 172, 'max_height': 185
            },
            'soft': {
                'preferred_religions': ["Buddhist"], 'religion_weight': 4,
                'preferred_locations': ["Kandy", "Colombo"], 'location_weight': 4,
                'preferred_educations': ["Bachelor's", "Master's", "PhD"], 'education_weight': 5,
                'preferred_professions': ["Doctor", "Academician", "Banker"], 'profession_weight': 4,
                'preferred_min_height': 175, 'preferred_max_height': 182, 'height_weight': 3
            }
        },
        {
            'gender': 'Female',
            'birth_year': 2002, # Age 24
            'height': 158,
            'education': "Bachelor's in Fine Arts",
            'profession': "Interior Designer",
            'location': "Galle",
            'religion': "Christian",
            'caste': "Karava",
            'bio': "Cheerful, outgoing, interior decorator. Passionate about ocean conservation and baking.",
            'rasi': "Kanya", 'nakshatra': "Chitra", 'lagnam': "Tula",
            'hard': {
                'min_age': 23, 'max_age': 29,
                'religions': ["Christian", "Buddhist"],
                'locations': ["Galle", "Colombo"],
                'min_height': 168, 'max_height': 180
            },
            'soft': {
                'preferred_religions': ["Christian"], 'religion_weight': 4,
                'preferred_locations': ["Galle"], 'location_weight': 3,
                'preferred_educations': ["Bachelor's"], 'education_weight': 2,
                'preferred_professions': ["Creative Director", "Architect", "Designer"], 'profession_weight': 4,
                'preferred_min_height': 170, 'preferred_max_height': 175, 'height_weight': 2
            }
        },
        {
            'gender': 'Female',
            'birth_year': 1999, # Age 27
            'height': 160,
            'education': "Master's in Literature",
            'profession': "High School Teacher",
            'location': "Jaffna",
            'religion': "Hindu",
            'caste': "Vellalar",
            'bio': "Passionate educator, love poetry, writing short stories, and yoga. Seeking an intellectual partner.",
            'rasi': "Vrischika", 'nakshatra': "Jyeshta", 'lagnam': "Vrischika",
            'hard': {
                'min_age': 26, 'max_age': 32,
                'religions': ["Hindu"],
                'locations': ["Jaffna"],
                'min_height': 170, 'max_height': 182
            },
            'soft': {
                'preferred_religions': ["Hindu"], 'religion_weight': 5,
                'preferred_locations': ["Jaffna"], 'location_weight': 4,
                'preferred_educations': ["Master's", "PhD"], 'education_weight': 4,
                'preferred_professions': ["Research Scientist", "Teacher", "Engineer"], 'profession_weight': 4,
                'preferred_min_height': 175, 'preferred_max_height': 180, 'height_weight': 2
            }
        },
        {
            'gender': 'Female',
            'birth_year': 1995, # Age 31
            'height': 168,
            'education': "Bachelor's in Pharmacy",
            'profession': "Pharmacist",
            'location': "Colombo",
            'religion': "Muslim",
            'caste': "N/A",
            'bio': "Simple, family-oriented, working professional. Enjoy baking and travel.",
            'rasi': "Mesha", 'nakshatra': "Bharani", 'lagnam': "Dhanu",
            'hard': {
                'min_age': 30, 'max_age': 36,
                'religions': ["Muslim"],
                'locations': ["Colombo"],
                'min_height': 175, 'max_height': 190
            },
            'soft': {
                'preferred_religions': ["Muslim"], 'religion_weight': 5,
                'preferred_locations': ["Colombo"], 'location_weight': 5,
                'preferred_educations': ["Bachelor's", "Master's"], 'education_weight': 3,
                'preferred_professions': ["Attorney", "Doctor", "Pharmacist"], 'profession_weight': 3,
                'preferred_min_height': 178, 'preferred_max_height': 185, 'height_weight': 2
            }
        }
    ]

    for p in profiles_data:
        # Calculate date of birth based on birth year
        today = datetime.date.today()
        dob = datetime.date(p['birth_year'], today.month, today.day)
        
        seeker = SeekerProfile.objects.create(
            gender=p['gender'],
            date_of_birth=dob,
            height=p['height'],
            education=p['education'],
            profession=p['profession'],
            location=p['location'],
            religion=p['religion'],
            caste=p['caste'],
            bio=p['bio'],
            is_active=True
        )
        
        HardConstraints.objects.create(
            seeker=seeker,
            min_age=p['hard']['min_age'],
            max_age=p['hard']['max_age'],
            religions=p['hard']['religions'],
            locations=p['hard']['locations'],
            min_height=p['hard']['min_height'],
            max_height=p['hard']['max_height']
        )
        
        SoftConstraints.objects.create(
            seeker=seeker,
            preferred_religions=p['soft']['preferred_religions'],
            religion_weight=p['soft']['religion_weight'],
            preferred_locations=p['soft']['preferred_locations'],
            location_weight=p['soft']['location_weight'],
            preferred_educations=p['soft']['preferred_educations'],
            education_weight=p['soft']['education_weight'],
            preferred_professions=p['soft']['preferred_professions'],
            profession_weight=p['soft']['profession_weight'],
            preferred_min_height=p['soft']['preferred_min_height'],
            preferred_max_height=p['soft']['preferred_max_height'],
            height_weight=p['soft']['height_weight']
        )
        
        HoroscopeDetails.objects.create(
            seeker=seeker,
            rasi=p['rasi'],
            nakshatra=p['nakshatra'],
            lagnam=p['lagnam'],
            is_enabled=True
        )

        print(f"Created profile {seeker.seeker_code} - {seeker.gender}")

    print("Database seeding completed successfully!")

if __name__ == "__main__":
    seed_data()
