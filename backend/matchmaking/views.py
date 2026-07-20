from rest_framework import generics, status, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny
from .models import TrialInterest, TrialSkip
from django.utils.dateparse import parse_date

from .models import PersonalInfo, PartnerPreference


def compute_compatibility(candidate, viewer_prefs):
    """Shared by the card serializer (per-row display) and the feed view
    (sorting/picking the best match) so the two never drift apart."""
    if not viewer_prefs:
        return 70  # neutral default — no trial profile/preferences to score against yet

    checks = [
        (viewer_prefs.min_age <= candidate.age <= viewer_prefs.max_age),
        (viewer_prefs.min_height <= candidate.height <= viewer_prefs.max_height),
    ]
    weighted = [
        (viewer_prefs.preferred_religions, candidate.religion),
        (viewer_prefs.preferred_castes, candidate.caste),
        (viewer_prefs.preferred_provinces, candidate.province),
        (viewer_prefs.preferred_districts, candidate.district),
        (viewer_prefs.preferred_occupations, candidate.occupation),
        (viewer_prefs.preferred_family_backgrounds, candidate.family_background),
    ]
    for preferred_list, value in weighted:
        if preferred_list:
            checks.append(value in preferred_list)

    # Education — both sides are lists (candidate may hold several
    # qualifications), so any overlap counts as a match.
    if viewer_prefs.preferred_educations:
        checks.append(bool(set(viewer_prefs.preferred_educations) & set(candidate.highest_qualifications or [])))

    # Lifestyle acceptability lists — empty means "doesn't matter".
    if viewer_prefs.smoking_acceptable:
        checks.append(candidate.smoking in viewer_prefs.smoking_acceptable)
    if viewer_prefs.drinking_acceptable:
        checks.append(candidate.drinking in viewer_prefs.drinking_acceptable)

    if viewer_prefs.horoscope_required:
        checks.append(bool(candidate.horoscope_available))

    if not checks:
        return 70
    return round(100 * sum(1 for c in checks if c) / len(checks))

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


class PersonalInfoCardSerializer(serializers.ModelSerializer):
    """
    Anonymous matchmaking feed card — deliberately excludes anything that
    could identify a real person (name, exact age/height, email, NIC,
    address, phone, photo). Only coarse categorical details plus a
    computed compatibility score are exposed, same principle as the
    profiles app's card serializer.
    """
    age_range = serializers.SerializerMethodField()
    height_range = serializers.SerializerMethodField()
    compatibility = serializers.SerializerMethodField()

    class Meta:
        model = PersonalInfo
        fields = [
            'id', 'age_range', 'height_range', 'gender', 'province', 'district',
            'occupation', 'religion', 'caste', 'horoscope_available',
            'family_background', 'compatibility',
        ]

    def get_age_range(self, obj):
        return f"{max(obj.age - 2, 18)} - {obj.age + 2}"

    def get_height_range(self, obj):
        return f"{obj.height - 3}cm - {obj.height + 3}cm"

    def get_compatibility(self, obj):
        return compute_compatibility(obj, self.context.get('viewer_prefs'))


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
            target_castes_array = request.POST.getlist('pref_castes[]')
            target_educations_array = request.POST.getlist('pref_educations[]')
            target_occupations_array = request.POST.getlist('pref_occupations[]')
            smoking_acceptable_array = request.POST.getlist('pref_smoking[]')
            drinking_acceptable_array = request.POST.getlist('pref_drinking[]')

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
            pref_family_background = data.get('pref_family_background', '').strip()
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
                    'preferred_castes': target_castes_array,
                    'preferred_educations': target_educations_array,
                    'preferred_occupations': target_occupations_array,
                    'preferred_family_backgrounds': [pref_family_background] if pref_family_background else [],

                    # Lifestyle
                    'smoking_acceptable': smoking_acceptable_array,
                    'drinking_acceptable': drinking_acceptable_array,
                    'accepts_children': data.get('pref_accepts_children', "Doesn't Matter"),
                    'horoscope_required': data.get('pref_horoscope_required') == 'true',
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
    Returns the single most-compatible candidate for the viewer (opposite
    gender only), so the dashboard shows one profile at a time rather than
    a browsable grid — "Not Interested" (see SkipCandidateView) excludes
    that candidate going forward and this endpoint naturally surfaces the
    next-best one on refetch. Anonymous by design (AllowAny, pre-registration
    trial browsing) — see PersonalInfoCardSerializer for exactly what that
    does and doesn't expose.
    """
    permission_classes = [AllowAny]
    serializer_class = PersonalInfoCardSerializer

    def _get_viewer(self):
        viewer_email = self.request.query_params.get('userId', '').strip()
        if not viewer_email or viewer_email == 'anonymous':
            return None
        return PersonalInfo.objects.filter(email__iexact=viewer_email).first()

    def get_queryset(self):
        qs = PersonalInfo.objects.all()
        viewer = self._get_viewer()

        if viewer:
            qs = qs.exclude(pk=viewer.pk)
            # Opposite gender only.
            opposite_gender = 'F' if viewer.gender == 'M' else 'M'
            qs = qs.filter(gender=opposite_gender)
            # Never resurface someone already skipped or already
            # expressed interest in.
            seen_ids = list(
                TrialSkip.objects.filter(viewer=viewer).values_list('candidate_id', flat=True)
            ) + list(
                TrialInterest.objects.filter(viewer=viewer).values_list('candidate_id', flat=True)
            )
            qs = qs.exclude(pk__in=seen_ids)

        params = self.request.query_params
        if params.get('ageMin'):
            qs = qs.filter(age__gte=params['ageMin'])
        if params.get('ageMax'):
            qs = qs.filter(age__lte=params['ageMax'])
        if params.get('religion'):
            qs = qs.filter(religion__icontains=params['religion'])
        if params.get('caste'):
            qs = qs.filter(caste__icontains=params['caste'])
        if params.get('district'):
            qs = qs.filter(district__icontains=params['district'])

        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        viewer = self._get_viewer()
        context['viewer_prefs'] = (
            PartnerPreference.objects.filter(personal_info=viewer).first() if viewer else None
        )
        return context

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        viewer_prefs = self.get_serializer_context()['viewer_prefs']
        candidates = sorted(
            queryset, key=lambda c: compute_compatibility(c, viewer_prefs), reverse=True
        )
        top = candidates[:1]
        serializer = self.get_serializer(top, many=True)
        return Response(serializer.data)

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


class SkipCandidateView(APIView):
    """
    POST /api/matchmaking/skip/
    Body: { "viewer_email": "...", "candidate_id": <PersonalInfo id> }

    Records a "Not Interested" so the feed never resurfaces this pairing —
    the next call to MatchFeedAndAdvancedFilterView naturally returns the
    next most-compatible candidate instead.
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

        TrialSkip.objects.get_or_create(viewer=viewer, candidate=candidate)
        return Response({'message': 'Skipped.', 'viewer_id': viewer.id, 'candidate_id': candidate.id}, status=201)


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
 