from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
import datetime
from .models import SeekerProfile, HardConstraints, SoftConstraints, HoroscopeDetails, MatchResult
from .matching import evaluate_hard_constraints, evaluate_soft_score, calculate_porondam_score

class MatchmakingEngineTestCase(TestCase):
    def setUp(self):
        # Create Seeker A (Male, Age 28)
        self.seeker_a = SeekerProfile.objects.create(
            gender='Male',
            date_of_birth=datetime.date.today() - datetime.timedelta(days=28*365),
            height=175,
            education="Bachelor's",
            profession="Software Engineer",
            location="Colombo",
            religion="Hindu",
            caste="Govigama",
            bio="Seeking a compatible partner."
        )
        self.hc_a = HardConstraints.objects.create(
            seeker=self.seeker_a,
            min_age=20,
            max_age=30,
            religions=["Hindu"],
            locations=["Colombo", "Kandy"],
            min_height=150,
            max_height=180
        )
        self.sc_a = SoftConstraints.objects.create(
            seeker=self.seeker_a,
            preferred_religions=["Hindu"],
            religion_weight=5,
            preferred_locations=["Colombo"],
            location_weight=3,
            preferred_educations=["Bachelor's", "Master's"],
            education_weight=2
        )
        self.horo_a = HoroscopeDetails.objects.create(
            seeker=self.seeker_a,
            rasi="Mesha",
            nakshatra="Aswini",
            lagnam="Mesha",
            kuja_dosha="No",
            is_enabled=True
        )

        # Create Seeker B (Female, Age 25, compatible with A)
        self.seeker_b = SeekerProfile.objects.create(
            gender='Female',
            date_of_birth=datetime.date.today() - datetime.timedelta(days=25*365),
            height=165,
            education="Master's",
            profession="Doctor",
            location="Colombo",
            religion="Hindu",
            caste="Govigama",
            bio="Hello there."
        )
        self.hc_b = HardConstraints.objects.create(
            seeker=self.seeker_b,
            min_age=25,
            max_age=35,
            religions=["Hindu"],
            locations=["Colombo"],
            min_height=170,
            max_height=190
        )
        self.sc_b = SoftConstraints.objects.create(
            seeker=self.seeker_b,
            preferred_religions=["Hindu"],
            religion_weight=4,
            preferred_locations=["Colombo"],
            location_weight=4
        )
        self.horo_b = HoroscopeDetails.objects.create(
            seeker=self.seeker_b,
            rasi="Meena",
            nakshatra="Revati",
            lagnam="Kataka",
            kuja_dosha="No",
            is_enabled=True
        )

        # Create Seeker C (Female, Age 40, incompatible age with A)
        self.seeker_c = SeekerProfile.objects.create(
            gender='Female',
            date_of_birth=datetime.date.today() - datetime.timedelta(days=40*365),
            height=160,
            education="PhD",
            profession="Professor",
            location="Galle",
            religion="Buddhist",
            caste="Karava",
            bio="Incompatible."
        )
        self.hc_c = HardConstraints.objects.create(
            seeker=self.seeker_c,
            min_age=35,
            max_age=45
        )
        self.sc_c = SoftConstraints.objects.create(
            seeker=self.seeker_c
        )
        self.horo_c = HoroscopeDetails.objects.create(
            seeker=self.seeker_c,
            rasi="Simha",
            nakshatra="Magha",
            is_enabled=True
        )

        self.client = APIClient()

    def test_hard_constraints_validation(self):
        # A and B should satisfy each other's hard constraints
        self.assertTrue(evaluate_hard_constraints(self.seeker_a, self.seeker_b))
        
        # A and C should fail because C is 40 (A's max age is 30)
        self.assertFalse(evaluate_hard_constraints(self.seeker_a, self.seeker_c))

        # A and A should fail because they have same gender
        self.assertFalse(evaluate_hard_constraints(self.seeker_a, self.seeker_a))

    def test_soft_constraints_scoring(self):
        # Compute soft score for A and B
        score = evaluate_soft_score(self.seeker_a, self.seeker_b)
        # B matches A's preferred religion (Hindu), preferred location (Colombo), and preferred education (Master's)
        # A matches B's preferred religion (Hindu) and location (Colombo)
        # They should have a very high compatibility score
        self.assertGreater(score, 80.0)

    def test_porondam_horoscope_matching(self):
        # Aswini (Bride/Groom) & Revati (Bride/Groom)
        # Aswini = index 1, Revati = index 27
        # Both are Deva Gana, which is a perfect Gana match (6 points)
        res = calculate_porondam_score(self.horo_b, self.horo_a) # Bride is B (Revati), Groom is A (Aswini)
        
        self.assertGreater(res['total_score'], 0.0)
        self.assertIn('Gana', res['breakdown'])
        self.assertEqual(res['breakdown']['Gana']['score'], 6.0) # Deva-Deva match is 6 points

    def test_api_suggestions_and_warnings(self):
        # Test Suggestions API
        url = reverse('profile-suggestions', kwargs={'pk': self.seeker_a.id})
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Should return B but not C (due to hard constraint filter)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['seeker_code'], self.seeker_b.seeker_code)
        self.assertGreater(response.data[0]['score'], 50.0)

        # Test Warnings API
        url_warn = reverse('profile-warnings', kwargs={'pk': self.seeker_a.id})
        response_warn = self.client.get(url_warn)
        self.assertEqual(response_warn.status_code, status.HTTP_200_OK)
        # Should have empty or few warnings because A is mostly set up
        self.assertIn('warnings', response_warn.data)
