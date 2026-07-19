from rest_framework import generics, status, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny
from .models import TrialInterest
from django.utils.dateparse import parse_date

from .models import PersonalInfo, PartnerPreference

# ==========================================
# REST FRAMEWORK SERIALIZERS
# ==========================================

class PersonalInfoSerializer(serializers.ModelSerializer):
    """
    Serializer to map the PersonalInfo model into clean JSON structures
    for frontend dashboard consumption.
    """
    class Meta:
        model = PersonalInfo
        fields = '__all__'


# ==========================================
# API CONTROLLER VIEWS
# ==========================================

class SaveProfileAndPreferencesView(APIView):
    """
    Open API View handling multi-part complex payloads, parsing array list selections
    and true file streams safely into local storage fields without authorization blocks.
    """
    parser_classes = (MultiPartParser, FormParser)
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        data = request.data
        email_identifier = data.get('email', '').strip()

        if not email_identifier:
            return Response(
                {"error": "An email identifier key is required to compile this profile entry."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Internal key converters mapping verbose names to model criteria
            gender_map = {'Male': 'M', 'Female': 'F'}
            role_map = {'Groom': 'G', 'Bride': 'B'}

            # Safely capture array lists out of FormData entries using getlist()
            qualifications_array = request.POST.getlist('highest_qualifications[]')
            target_religions_array = request.POST.getlist('pref_religions[]')
            target_districts_array = request.POST.getlist('pref_districts[]')

            # Determine whether horoscope metrics are provided
            has_horoscope = 'horoscope_image' in request.FILES or bool(data.get('nakatha'))

            # Safe conversion helpers to prevent faults from empty frontend inputs
            def safe_int(val, fallback=0):
                if not val:
                    return fallback
                try:
                    return int(str(val).replace(",", "").strip())
                except:
                    return fallback

            def safe_float(val, fallback=0.0):
                if not val:
                    return fallback
                try:
                    return float(str(val).replace(",", "").strip())
                except:
                    return fallback

            # 1. Store or update Personal Information dataset
            profile, _ = PersonalInfo.objects.update_or_create(
                email=email_identifier,
                defaults={
                    'preferred_name': data.get('preferred_name', ''),
                    'gender': gender_map.get(data.get('gender'), 'M'),
                    'bride_or_groom': role_map.get(data.get('role'), 'G'),
                    'date_of_birth': data.get('date_of_birth', '1998-05-12'),
                    'age': safe_int(data.get('age'), 28),
                    'nic': data.get('nic', 'TEMPNIC1234'),
                    'whatsapp': data.get('phone', ''),
                    'address': data.get('address', 'Not Provided'),
                    'province': data.get('province', 'Western'),
                    'district': data.get('district', 'Colombo'),
                    'city': data.get('city', 'Colombo'),
                    'height': safe_int(data.get('height'), 170),
                    'weight': safe_int(data.get('weight'), 60),
                    'body_type': data.get('body_type', 'Average'),
                    'skin_tone': data.get('skin_tone', 'Tan'),
                    'occupation': data.get('occupation', ''),
                    'monthly_income': safe_float(data.get('monthly_income'), 0.0),
                    
                    # Core multi-select fields
                    'highest_qualifications': qualifications_array,
                    
                    # Religious & Astrology parameters
                    'religion': data.get('religion', 'Buddhist'),
                    'caste': data.get('caste', 'Govi'),
                    'nakatha': data.get('nakatha', ''),
                    'birth_time': data.get('birth_time', ''),
                    'birth_place': data.get('birth_place', ''),
                    'horoscope_available': has_horoscope,

                    # Read binary objects safely out of request file buffers
                    'profile_picture': request.FILES.get('profile_picture'),
                    'horoscope_image': request.FILES.get('horoscope_image'),
                    
                    'family_income': safe_float(data.get('family_income'), 0.0),
                    'family_background': data.get('family_background', 'Moderate')[:20],
                }
            )

            # 2. Store or update Target Preferences dataset linked to the above record
            PartnerPreference.objects.update_or_create(
                personal_info=profile,
                defaults={
                    'min_age': safe_int(data.get('pref_min_age'), 18),
                    'max_age': safe_int(data.get('pref_max_age'), 60),
                    'min_height': safe_int(data.get('pref_min_height'), 120),
                    'max_height': safe_int(data.get('pref_max_height'), 220),
                    'min_income': safe_float(data.get('pref_min_income'), 0.0),
                    
                    # Core preference multi-select mappings
                    'preferred_religions': target_religions_array,
                    'preferred_districts': target_districts_array,
                }
            )

            return Response(
                {
                    "status": "success",
                    "message": "Matchmaking record compiled smoothly.",
                    "profile_id": profile.id
                },
                status=status.HTTP_200_OK
            )

        except Exception as e:
            print("!!! WIZARD RUNTIME EXCEPTION FAULT LOG:", str(e))
            return Response(
                {"status": "error", "message": f"Data process error: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )


class MatchFeedAndAdvancedFilterView(generics.ListAPIView):
    """
    Handles returning lists of processed profile candidates to the dashboard feed
    """
    permission_classes = [AllowAny]
    serializer_class = PersonalInfoSerializer

    def get_queryset(self):
        qs = PersonalInfo.objects.all()
        viewer_email = self.request.query_params.get('userId', '').strip()
        if viewer_email and viewer_email != 'anonymous':
            qs = qs.exclude(email__iexact=viewer_email)
        return qs
    
class AcceptCandidateView(APIView):
    """
    POST /api/matchmaking/accept/
    Body: { "viewer_email": "...", "candidate_id": <PersonalInfo id> }
 
    No authentication — the viewer isn't registered yet. `viewer_email`
    must match the email they used when filling the trial wizard
    (MultiStepProfileForm / ProgressiveRegistrationWizard), which is
    how their own PersonalInfo row is found.
    """
    permission_classes = [AllowAny]
 
    def post(self, request):
        viewer_email = (request.data.get('viewer_email') or '').strip().lower()
        candidate_id = request.data.get('candidate_id')
        if not viewer_email or not candidate_id:
            return Response({'error': 'viewer_email and candidate_id are required'}, status=400)
 
        viewer = PersonalInfo.objects.filter(email__iexact=viewer_email).first()
        if not viewer:
            return Response({'error': 'No trial profile found for that email. Complete the trial form first.'}, status=404)
 
        candidate = PersonalInfo.objects.filter(pk=candidate_id).first()
        if not candidate:
            return Response({'error': 'Candidate not found'}, status=404)
 
        if viewer.id == candidate.id:
            return Response({'error': 'Cannot express interest in yourself'}, status=400)
 
        TrialInterest.objects.get_or_create(viewer=viewer, candidate=candidate)
        return Response({
            'message': 'Interest recorded. Complete registration to activate this match.',
            'viewer_id': viewer.id,
            'candidate_id': candidate.id,
        }, status=201)
 
 
class WhoAmITrialView(APIView):
    """
    GET /api/matchmaking/whoami/?email=...
    Small helper so the dashboard can resolve "which trial row am I"
    from the email stored client-side after the wizard, instead of a
    hardcoded test id.
    """
    permission_classes = [AllowAny]
 
    def get(self, request):
        email = (request.query_params.get('email') or '').strip().lower()
        if not email:
            return Response({'found': False})
        trial = PersonalInfo.objects.filter(email__iexact=email).first()
        if not trial:
            return Response({'found': False})
        return Response({'found': True, 'id': trial.id, 'preferred_name': trial.preferred_name})
 