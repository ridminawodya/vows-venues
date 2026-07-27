# matchmaking/views.py
import logging
from datetime import datetime

from rest_framework import generics, status, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny

from .models import TrialInterest, TrialSkip, PersonalInfo, PartnerPreference

logger = logging.getLogger(__name__)

try:
    from matching.engine import MLEliteMatchEngine
    ADVANCED_ENGINE = MLEliteMatchEngine()
except ImportError as e:
    logger.warning(f"MLEliteMatchEngine not found or failed to load: {e}. Falling back to legacy rules.")
    ADVANCED_ENGINE = None

# ── Legacy Category Weights ─────────────────────────────────────────────
WEIGHT_AGE, WEIGHT_HEIGHT, WEIGHT_INCOME = 0.12, 0.05, 0.05
WEIGHT_RELIGION, WEIGHT_CASTE, WEIGHT_LOCATION = 0.14, 0.08, 0.10
WEIGHT_EDUCATION, WEIGHT_OCCUPATION, WEIGHT_FAMILY_BACKGROUND = 0.08, 0.07, 0.10
WEIGHT_LIFESTYLE, WEIGHT_HOROSCOPE = 0.06, 0.05
PREFERENCE_WEIGHT_TOTAL = 0.90
WEIGHT_INTERESTS = 0.10
FORWARD_WEIGHT, REVERSE_WEIGHT = 0.7, 0.3

# --- Legacy Fallback Scoring Helpers ---
def _range_fit(value, min_v, max_v, tolerance):
    if value is None: return 1.0
    if min_v <= value <= max_v: return 1.0
    distance = (min_v - value) if value < min_v else (value - max_v)
    return max(0.0, 1.0 - distance / tolerance)

def _income_fit(candidate_income, min_income):
    if not min_income or min_income <= 0: return 1.0
    if not candidate_income: return 0.0
    return max(0.0, min(1.0, float(candidate_income) / float(min_income)))

def _list_fit(preferred_list, value):
    if not preferred_list: return 1.0
    return 1.0 if value in preferred_list else 0.0

def _overlap_fit(preferred_list, candidate_values):
    if not preferred_list: return 1.0
    return 1.0 if set(preferred_list) & set(candidate_values or []) else 0.0

def _jaccard_fit(values_a, values_b):
    a, b = set(values_a or []), set(values_b or [])
    if not a or not b: return 0.5
    return len(a & b) / len(a | b)

def _preference_fit_score(profile, prefs):
    if not prefs: return 70.0 
    location_pref = list(prefs.preferred_provinces) + list(prefs.preferred_districts)
    location_value = profile.district if profile.district in prefs.preferred_districts else profile.province
    lifestyle_checks = []
    if prefs.smoking_acceptable:
        lifestyle_checks.append(1.0 if profile.smoking in prefs.smoking_acceptable else 0.0)
    if prefs.drinking_acceptable:
        lifestyle_checks.append(1.0 if profile.drinking in prefs.drinking_acceptable else 0.0)
    lifestyle_score = sum(lifestyle_checks) / len(lifestyle_checks) if lifestyle_checks else 1.0
    horoscope_score = 1.0 if (not prefs.horoscope_required or profile.horoscope_available) else 0.0

    weighted_score = (
        WEIGHT_AGE * _range_fit(profile.age, prefs.min_age, prefs.max_age, 8) +
        WEIGHT_HEIGHT * _range_fit(profile.height, prefs.min_height, prefs.max_height, 15) +
        WEIGHT_INCOME * _income_fit(profile.monthly_income, prefs.min_income) +
        WEIGHT_RELIGION * _list_fit(prefs.preferred_religions, profile.religion) +
        WEIGHT_CASTE * _list_fit(prefs.preferred_castes, profile.caste) +
        WEIGHT_LOCATION * _list_fit(location_pref, location_value) +
        WEIGHT_EDUCATION * _overlap_fit(prefs.preferred_educations, profile.highest_qualifications) +
        WEIGHT_OCCUPATION * _list_fit(prefs.preferred_occupations, profile.occupation) +
        WEIGHT_FAMILY_BACKGROUND * _list_fit(prefs.preferred_family_backgrounds, profile.family_background) +
        WEIGHT_LIFESTYLE * lifestyle_score +
        WEIGHT_HOROSCOPE * horoscope_score
    )
    return (weighted_score / PREFERENCE_WEIGHT_TOTAL) * 100

def compute_compatibility(candidate, viewer, viewer_prefs):
    """Bridge function prioritizing the advanced engine with a legacy fallback."""
    if ADVANCED_ENGINE and viewer:
        try:
            advanced_scores = ADVANCED_ENGINE.score_pair(viewer, candidate)
            if advanced_scores:
                return advanced_scores.get('overall_score', 0.0)
        except Exception as e:
            logger.error(f"Advanced engine failed during scoring, falling back: {e}")

    forward = _preference_fit_score(candidate, viewer_prefs)
    candidate_prefs = getattr(candidate, "preferences", None)
    
    if candidate_prefs and viewer:
        reverse = _preference_fit_score(viewer, candidate_prefs)
        blended = FORWARD_WEIGHT * forward + REVERSE_WEIGHT * reverse
    else:
        blended = forward

    interest_bonus = _jaccard_fit(candidate.hobbies, viewer.hobbies if viewer else None)
    final = blended * (1 - WEIGHT_INTERESTS) + (interest_bonus * 100) * WEIGHT_INTERESTS
    return round(max(0.0, min(100.0, final)))

# --- Serializers ---
class PersonalInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = PersonalInfo
        fields = '__all__'

class PersonalInfoCardSerializer(serializers.ModelSerializer):
    age_range = serializers.SerializerMethodField()
    height_range = serializers.SerializerMethodField()
    compatibility = serializers.SerializerMethodField()
    advanced_metrics = serializers.SerializerMethodField()

    class Meta:
        model = PersonalInfo
        fields = [
            'id', 'age_range', 'height_range', 'gender', 'province', 'district',
            'occupation', 'religion', 'caste', 'horoscope_available',
            'family_background', 'compatibility', 'advanced_metrics'
        ]

    def get_age_range(self, obj): return f"{max(obj.age - 2, 18)} - {obj.age + 2}"
    def get_height_range(self, obj): return f"{obj.height - 3}cm - {obj.height + 3}cm"
    
    def get_compatibility(self, obj):
        return compute_compatibility(obj, self.context.get('viewer'), self.context.get('viewer_prefs'))

    def get_advanced_metrics(self, obj):
        if not ADVANCED_ENGINE or not self.context.get('viewer'):
            return None
        try:
            return ADVANCED_ENGINE.score_pair(self.context.get('viewer'), obj)
        except Exception:
            return None

# --- Views ---
class SaveProfileAndPreferencesView(APIView):
    parser_classes = (MultiPartParser, FormParser)
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        data = request.data
        email_identifier = data.get('email', '').strip()

        if not email_identifier:
            return Response({"error": "An email identifier key is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            gender_map = {'Male': 'M', 'Female': 'F'}
            role_map = {'Groom': 'G', 'Bride': 'B'}

            def safe_int(val, fallback=0):
                try: return int(str(val).replace(",", "").strip()) if val else fallback
                except: return fallback

            def safe_float(val, fallback=0.0):
                try: return float(str(val).replace(",", "").strip()) if val else fallback
                except: return fallback

            # Geo and Time Data for Swiss Ephemeris
            birth_date_str = data.get('date_of_birth', '1998-05-12')
            birth_time_str = data.get('birth_time', '12:00:00')
            birth_lat = safe_float(data.get('birth_lat'), 6.9271)  
            birth_lon = safe_float(data.get('birth_lon'), 79.8612)

            try:
                exact_birth_datetime = datetime.strptime(f"{birth_date_str} {birth_time_str}", "%Y-%m-%d %H:%M:%S")
            except ValueError:
                exact_birth_datetime = None

            profile, _ = PersonalInfo.objects.update_or_create(
                email=email_identifier,
                defaults={
                    'preferred_name': data.get('preferred_name', ''),
                    'gender': gender_map.get(data.get('gender'), 'M'),
                    'bride_or_groom': role_map.get(data.get('role'), 'G'),
                    'date_of_birth': birth_date_str,
                    'birth_time': birth_time_str,
                    'birth_datetime': exact_birth_datetime,
                    'birth_lat': birth_lat,
                    'birth_lon': birth_lon,
                    'birth_place': data.get('birth_place', ''),
                    'age': safe_int(data.get('age'), 28),
                    'nic': data.get('nic', 'TEMPNIC1234'),
                    'whatsapp': data.get('phone', ''),
                    'province': data.get('province', 'Western'),
                    'district': data.get('district', 'Colombo'),
                    'height': safe_int(data.get('height'), 170),
                    'occupation': data.get('occupation', ''),
                    'monthly_income': safe_float(data.get('monthly_income'), 0.0),
                    'highest_qualifications': request.POST.getlist('highest_qualifications[]'),
                    'hobbies': request.POST.getlist('hobbies[]'),
                    'religion': data.get('religion', 'Buddhist'),
                    'caste': data.get('caste', 'Govi'),
                    'horoscope_available': 'horoscope_image' in request.FILES or bool(data.get('nakatha')),
                    'profile_picture': request.FILES.get('profile_picture'),
                    'family_background': data.get('family_background', 'Moderate')[:20],
                }
            )

            PartnerPreference.objects.update_or_create(
                personal_info=profile,
                defaults={
                    'min_age': safe_int(data.get('pref_min_age'), 18),
                    'max_age': safe_int(data.get('pref_max_age'), 60),
                    'preferred_religions': request.POST.getlist('pref_religions[]'),
                    'preferred_districts': request.POST.getlist('pref_districts[]'),
                    'preferred_castes': request.POST.getlist('pref_castes[]'),
                    'preferred_educations': request.POST.getlist('pref_educations[]'),
                }
            )

            return Response({"status": "success", "profile_id": profile.id}, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"WIZARD RUNTIME EXCEPTION FAULT LOG: {str(e)}")
            return Response({"status": "error", "message": str(e)}, status=status.HTTP_400_BAD_REQUEST)

class MatchFeedAndAdvancedFilterView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = PersonalInfoCardSerializer

    def get_queryset(self):
        qs = PersonalInfo.objects.select_related('preferences').all()
        viewer_email = self.request.query_params.get('userId', '').strip()
        viewer = PersonalInfo.objects.filter(email__iexact=viewer_email).first() if viewer_email else None

        if viewer:
            qs = qs.exclude(pk=viewer.pk).filter(gender='F' if viewer.gender == 'M' else 'M')
            seen_ids = list(TrialSkip.objects.filter(viewer=viewer).values_list('candidate_id', flat=True)) + \
                       list(TrialInterest.objects.filter(viewer=viewer).values_list('candidate_id', flat=True))
            qs = qs.exclude(pk__in=seen_ids)

        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        viewer_email = self.request.query_params.get('userId', '').strip()
        viewer = PersonalInfo.objects.filter(email__iexact=viewer_email).first() if viewer_email else None
        context['viewer'] = viewer
        context['viewer_prefs'] = PartnerPreference.objects.filter(personal_info=viewer).first() if viewer else None
        return context

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        ctx = self.get_serializer_context()
        
        candidates = sorted(queryset, key=lambda c: compute_compatibility(c, ctx['viewer'], ctx['viewer_prefs']), reverse=True)
        serializer = self.get_serializer(candidates[:1], many=True, context=ctx)
        return Response(serializer.data)

class AcceptCandidateView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        viewer = PersonalInfo.objects.filter(email__iexact=request.data.get('viewer_email')).first()
        candidate = PersonalInfo.objects.filter(pk=request.data.get('candidate_id')).first()
        if not viewer or not candidate: return Response({'error': 'Not found'}, status=404)
        TrialInterest.objects.get_or_create(viewer=viewer, candidate=candidate)
        return Response({'message': 'Interest recorded.'}, status=201)

class SkipCandidateView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        viewer = PersonalInfo.objects.filter(email__iexact=request.data.get('viewer_email')).first()
        candidate = PersonalInfo.objects.filter(pk=request.data.get('candidate_id')).first()
        if not viewer or not candidate: return Response({'error': 'Not found'}, status=404)
        TrialSkip.objects.update_or_create(viewer=viewer, candidate=candidate, defaults={'reason': request.data.get('reason', 'other')})
        return Response({'message': 'Skipped.'}, status=201)

class WhoAmITrialView(APIView):
    permission_classes = [AllowAny]
    def get(self, request):
        trial = PersonalInfo.objects.filter(email__iexact=request.query_params.get('email', '')).first()
        return Response({'found': bool(trial), 'id': trial.id} if trial else {'found': False})