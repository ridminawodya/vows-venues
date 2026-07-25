from rest_framework import generics, status, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny
from .models import TrialInterest, TrialSkip
from django.utils.dateparse import parse_date

from .models import PersonalInfo, PartnerPreference


# ── Category weights ────────────────────────────────────────────────────
# WEIGHT_INTERESTS aside, the rest are the preference-fit categories used
# inside _preference_fit_score and must sum to (1.0 - WEIGHT_INTERESTS) =
# 0.90. Tuned so cultural/demographic fundamentals (religion, caste,
# location, family background) count for more than softer lifestyle
# signals, matching how these preferences are actually prioritized in
# this context — tune here, nowhere else.
WEIGHT_AGE = 0.12
WEIGHT_HEIGHT = 0.05
WEIGHT_INCOME = 0.05
WEIGHT_RELIGION = 0.14
WEIGHT_CASTE = 0.08
WEIGHT_LOCATION = 0.10
WEIGHT_EDUCATION = 0.08
WEIGHT_OCCUPATION = 0.07
WEIGHT_FAMILY_BACKGROUND = 0.10
WEIGHT_LIFESTYLE = 0.06
WEIGHT_HOROSCOPE = 0.05
PREFERENCE_WEIGHT_TOTAL = (
    WEIGHT_AGE + WEIGHT_HEIGHT + WEIGHT_INCOME + WEIGHT_RELIGION + WEIGHT_CASTE
    + WEIGHT_LOCATION + WEIGHT_EDUCATION + WEIGHT_OCCUPATION + WEIGHT_FAMILY_BACKGROUND
    + WEIGHT_LIFESTYLE + WEIGHT_HOROSCOPE
)  # 0.90

# Shared-interest bonus (hobbies/languages overlap) — the remaining
# weight budget, blended in separately since it isn't a "prefs" field.
WEIGHT_INTERESTS = 0.10

# How forward (candidate fits what the viewer wants) and reverse
# (viewer fits what the candidate wants) combine when the candidate has
# their own stated preferences. Weighted toward forward — this is still
# fundamentally "who's most compatible for the viewer" — but a real
# reciprocal fit meaningfully nudges the ranking, instead of surfacing a
# "best match" who would never have wanted the viewer back.
FORWARD_WEIGHT = 0.7
REVERSE_WEIGHT = 0.3


def _range_fit(value, min_v, max_v, tolerance):
    """1.0 inside [min_v, max_v]; decays linearly to 0 once `tolerance`
    units outside the boundary, instead of a hard cliff. A candidate one
    year outside a preferred age range is barely penalized; twenty years
    outside scores near zero."""
    if value is None:
        return 1.0
    if min_v <= value <= max_v:
        return 1.0
    distance = (min_v - value) if value < min_v else (value - max_v)
    return max(0.0, 1.0 - distance / tolerance)


def _income_fit(candidate_income, min_income):
    """1.0 at or above the floor; scales down proportionally below it.
    No preference set (min_income <= 0) is always a full match."""
    if not min_income or min_income <= 0:
        return 1.0
    if not candidate_income:
        return 0.0
    return max(0.0, min(1.0, float(candidate_income) / float(min_income)))


def _list_fit(preferred_list, value):
    """No stated preference (empty list) always fully matches — this
    dimension simply isn't a factor for that viewer, not a penalty."""
    if not preferred_list:
        return 1.0
    return 1.0 if value in preferred_list else 0.0


def _overlap_fit(preferred_list, candidate_values):
    """Any-overlap check for list-vs-list fields (e.g. education)."""
    if not preferred_list:
        return 1.0
    return 1.0 if set(preferred_list) & set(candidate_values or []) else 0.0


def _jaccard_fit(values_a, values_b):
    """Shared-interest signal (hobbies, languages) — no stated
    preference either side maps to, so unlike the fields above, no data
    on either side is treated as neutral (0.5) rather than an automatic
    full match; real overlap is real signal worth surfacing."""
    a, b = set(values_a or []), set(values_b or [])
    if not a or not b:
        return 0.5
    return len(a & b) / len(a | b)


def _preference_fit_score(profile, prefs):
    """How well `profile` satisfies `prefs` (0-100), covering every
    category EXCEPT shared interests (compute_compatibility blends that
    in separately, directly between the two people rather than
    "profile fits prefs" like everything here). One direction of the
    match — see compute_compatibility for how both directions combine."""
    if not prefs:
        return 70.0  # no preferences recorded yet to score against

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
        WEIGHT_AGE * _range_fit(profile.age, prefs.min_age, prefs.max_age, tolerance=8) +
        WEIGHT_HEIGHT * _range_fit(profile.height, prefs.min_height, prefs.max_height, tolerance=15) +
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
    # Rescale from the 0..PREFERENCE_WEIGHT_TOTAL budget to a clean 0-100.
    return (weighted_score / PREFERENCE_WEIGHT_TOTAL) * 100


def compute_compatibility(candidate, viewer, viewer_prefs):
    """Shared by the card serializer (per-row display) and the feed view
    (sorting/picking the best match) so the two never drift apart.

    Blends two directions: does the candidate satisfy what the viewer is
    looking for (forward), and — if the candidate has recorded their own
    preferences — does the viewer satisfy what the candidate is looking
    for (reverse). A pure forward-only score can surface someone as the
    viewer's "best match" who would never reciprocate; blending in the
    reverse direction favors candidates who are actually mutually viable.
    """
    forward = _preference_fit_score(candidate, viewer_prefs)

    candidate_prefs = getattr(candidate, "preferences", None)
    if candidate_prefs and viewer:
        reverse = _preference_fit_score(viewer, candidate_prefs)
        blended = FORWARD_WEIGHT * forward + REVERSE_WEIGHT * reverse
    else:
        blended = forward

    # Shared-interest bonus computed once, directly between the two
    # people (not "profile fits prefs" like everything else above).
    interest_bonus = _jaccard_fit(candidate.hobbies, viewer.hobbies if viewer else None)
    final = blended * (1 - WEIGHT_INTERESTS) + (interest_bonus * 100) * WEIGHT_INTERESTS

    return round(max(0.0, min(100.0, final)))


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
            # TEMP-DEV-NAME-REVEAL: 'preferred_name' added below for local
            # testing only — remove this field to restore full anonymity
            # (this endpoint is AllowAny / public). Do not push/merge with
            # this line present.
            'id', 'preferred_name', 'age_range', 'height_range', 'gender', 'province', 'district',
            'occupation', 'religion', 'caste', 'horoscope_available',
            'family_background', 'compatibility',
        ]

    def get_age_range(self, obj):
        return f"{max(obj.age - 2, 18)} - {obj.age + 2}"

    def get_height_range(self, obj):
        return f"{obj.height - 3}cm - {obj.height + 3}cm"

    def get_compatibility(self, obj):
        return compute_compatibility(obj, self.context.get('viewer'), self.context.get('viewer_prefs'))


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
            hobbies_array = request.POST.getlist('hobbies[]')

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
                    'hobbies': hobbies_array,
                    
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
        # select_related the reverse OneToOne so scoring reciprocal fit
        # (compute_compatibility's "reverse" direction) doesn't issue a
        # separate query per candidate while sorting the whole pool.
        qs = PersonalInfo.objects.select_related('preferences').all()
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

            # Steer future candidates away from attribute values the viewer
            # has already said "not interested" over (e.g. skipped someone
            # for their religion -> don't keep surfacing that religion).
            disliked = (
                TrialSkip.objects.filter(viewer=viewer)
                .exclude(reason='')
                .values_list('reason', 'reason_value')
            )
            for reason, value in disliked:
                field = SKIP_REASON_FIELD.get(reason)
                if field and value:
                    qs = qs.exclude(**{field: value})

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
        context['viewer'] = viewer
        context['viewer_prefs'] = (
            PartnerPreference.objects.filter(personal_info=viewer).first() if viewer else None
        )
        return context

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        ctx = self.get_serializer_context()
        viewer, viewer_prefs = ctx['viewer'], ctx['viewer_prefs']
        candidates = sorted(
            queryset, key=lambda c: compute_compatibility(c, viewer, viewer_prefs), reverse=True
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


# Maps a skip reason category to the PersonalInfo field it should steer
# future matches away from, and to the field actually holding that value on
# the candidate who was skipped for that reason (see SkipCandidateView and
# MatchFeedAndAdvancedFilterView.get_queryset).
SKIP_REASON_FIELD = {
    'religion': 'religion',
    'caste': 'caste',
    'location': 'district',
    'family_background': 'family_background',
    'occupation': 'occupation',
}


class SkipCandidateView(APIView):
    """
    POST /api/matchmaking/skip/
    Body: { "viewer_email": "...", "candidate_id": <PersonalInfo id>,
            "reason": "religion"|"caste"|"location"|"age"|"height"|
                      "family_background"|"occupation"|"other",
            "reason_detail": "<free text, only used when reason='other'>" }

    Records a "Not Interested" so the feed never resurfaces this pairing —
    the next call to MatchFeedAndAdvancedFilterView naturally returns the
    next most-compatible candidate instead. When `reason` names a
    categorical attribute (religion, caste, location, family background,
    occupation), the candidate's own value for that attribute is captured
    too, so the feed can also exclude future candidates sharing it. When
    `reason` is 'other', there's no field to steer the feed by, so
    `reason_detail` (free text from the user) is stored as-is instead —
    it's for a human to read later, not for the query to filter on.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        viewer_email = (request.data.get('viewer_email') or '').strip().lower()
        candidate_id = request.data.get('candidate_id')
        reason = (request.data.get('reason') or '').strip()
        reason_detail = (request.data.get('reason_detail') or '').strip()[:255]
        if not viewer_email or not candidate_id:
            return Response({'error': 'viewer_email and candidate_id are required'}, status=400)
        if reason and reason not in dict(TrialSkip.REASON_CHOICES):
            return Response({'error': 'Invalid reason'}, status=400)

        viewer = PersonalInfo.objects.filter(email__iexact=viewer_email).first()
        if not viewer:
            return Response({'error': 'No trial profile found for that email. Complete the trial form first.'}, status=404)

        candidate = PersonalInfo.objects.filter(pk=candidate_id).first()
        if not candidate:
            return Response({'error': 'Candidate not found'}, status=404)

        if reason == 'other':
            reason_value = reason_detail
        else:
            field = SKIP_REASON_FIELD.get(reason)
            reason_value = getattr(candidate, field, '') if field else ''

        TrialSkip.objects.update_or_create(
            viewer=viewer, candidate=candidate,
            defaults={'reason': reason, 'reason_value': reason_value},
        )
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
 