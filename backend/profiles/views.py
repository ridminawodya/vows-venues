from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import MatrimonialProfile

@api_view(['GET'])
def get_profiles(request):
    try:
       
        db_profiles = MatrimonialProfile.objects.all()
        profiles_list = []

        for p in db_profiles:
            interests_data = p.interests if isinstance(p.interests, list) else []
            profiles_list.append({
                "id": str(p.id),
                "fullName": p.full_name,
                "age": p.age,
                "ageRange": p.age_range if p.age_range else "25-30",
                "province": p.province if p.province else "Western",
                "educationLevel": p.education_level if p.education_level else "Bachelor's Degree",
                "profession": p.profession if p.profession else "Software Engineer",
                "professionCategory": p.profession_category if p.profession_category else "IT",
                "heightRange": p.height_range if p.height_range else "5'8\"",
                "familyValues": p.family_values if p.family_values else "Traditional",
                "education": p.education if p.education else "Not set",
                "district": p.district if p.district else "Colombo",
                "religion": p.religion if p.religion else "Buddhist",
                "interests": interests_data,
                "compatibility": p.compatibility if p.compatibility else 85,
                "isKycVerified": True,  
                "biography": p.biography if p.biography else "",
                "familyBackground": p.family_background if p.family_background else "",
                "lifestyle": p.lifestyle if p.lifestyle else "",
                "expectations": p.expectations if p.expectations else "",
                "phone": p.phone if p.phone else "",
                "email": p.email if p.email else "",
                "avatar": p.avatar if p.avatar else ""
            })

        
        dummy_profiles = [
            {
                "id": "dummy-1",
                "fullName": "Chamika Perera",
                "age": 28,
                "ageRange": "25-30",
                "province": "Western",
                "educationLevel": "Bachelor's Degree",
                "profession": "Senior Software Engineer",
                "professionCategory": "IT & Software",
                "heightRange": "5'8\" - 5'10\"",
                "familyValues": "Traditional",
                "education": "BSc in Computer Science at University of Moratuwa",
                "district": "Colombo",
                "religion": "Buddhist",
                "interests": ["Coding", "Photography", "Cricket", "Hiking"],
                "compatibility": 88,
                "isKycVerified": True,
                "biography": "I am a simple, down-to-earth person who loves technology and outdoor adventures. Looking for a kind-hearted partner.",
                "familyBackground": "Upper middle class family from Colombo. Father is a retired engineer, mother is a housewife.",
                "lifestyle": "Non-smoker, fitness enthusiast, loves traveling on weekends.",
                "expectations": "Looking for an educated, family-oriented partner with similar values.",
                "phone": "0771234567",
                "email": "chamika@example.com",
                "avatar": ""
            },
            {
                "id": "dummy-2",
                "fullName": "Nimesha Silva",
                "age": 26,
                "ageRange": "25-30",
                "province": "Central",
                "educationLevel": "Master's Degree",
                "profession": "Financial Analyst",
                "professionCategory": "Banking & Finance",
                "heightRange": "5'4\" - 5'6\"",
                "familyValues": "Moderate",
                "education": "MSc in Finance at University of Peradeniya",
                "district": "Kandy",
                "religion": "Catholic",
                "interests": ["Reading", "Baking", "Classical Music", "Traveling"],
                "compatibility": 92,
                "isKycVerified": True,
                "biography": "Optimistic and family-oriented individual working in the banking sector. I value honesty and mutual respect in a relationship.",
                "familyBackground": "Respectable family from Kandy. Parents are both retired school principals.",
                "lifestyle": "Loves quiet weekends, reads books, enjoys experimenting with new baking recipes.",
                "expectations": "Looking for a professionally established, caring partner who respects family bonds.",
                "phone": "0717654321",
                "email": "nimesha@example.com",
                "avatar": ""
            },
            {
                "id": "dummy-3",
                "fullName": "Kavindi Jayawardena",
                "age": 27,
                "ageRange": "25-30",
                "province": "Southern",
                "educationLevel": "MBBS (Doctor)",
                "profession": "Medical Officer",
                "professionCategory": "Healthcare & Medical",
                "heightRange": "5'2\" - 5'4\"",
                "familyValues": "Liberal",
                "education": "Faculty of Medicine, University of Ruhuna",
                "district": "Galle",
                "religion": "Buddhist",
                "interests": ["Gardening", "Yoga", "Movies", "Social Work"],
                "compatibility": 79,
                "isKycVerified": True,
                "biography": "Dedicated medical professional who balances career and personal life. I love peaceful environments and helping others.",
                "familyBackground": "Business background family based in Galle. Father owns a retail company.",
                "lifestyle": "Balanced, health-conscious, practices daily yoga and meditation.",
                "expectations": "A well-mannered, understanding partner, preferably from a similar professional background.",
                "phone": "0759998887",
                "email": "kavindi@example.com",
                "avatar": ""
            }
        ]

       
        return Response(profiles_list + dummy_profiles)
        
    except Exception as e:
        print(f"Error fetching profiles: {e}")
        return Response([])

@api_view(['GET'])\ndef get_current_user(request):
    return Response({
        "full_name": "Movindi Disalma",
        "profile_completion": 85,
        "proposals_received": 4,
        "new_matches": 6,
        "is_kyc_verified": True
    })