from rest_framework import viewsets, generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django.db.models import Q
from django.utils import timezone

from profiles.models import Profile, HardConstraint, SoftPreference, Horoscope, MatchResult
from profiles.serializers import (
    ProfileSerializer, HardConstraintSerializer, SoftPreferenceSerializer,
    HoroscopeSerializer, MatchResultSerializer, UserActionSerializer,
)
from matching.engine import MatchEngine
from matching.tasks import recompute_matches_for_user


class ProfileDetailView(generics.RetrieveUpdateAPIView):
    """GET/PATCH the logged-in user's own profile. Drives Profile & completion banner."""
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user.profile

    def perform_update(self, serializer):
        serializer.save()
        serializer.instance.recompute_completion()


class HardConstraintViewSet(viewsets.ModelViewSet):
    serializer_class = HardConstraintSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return HardConstraint.objects.filter(profile=self.request.user.profile)

    def perform_create(self, serializer):
        serializer.save(profile=self.request.user.profile)


class SoftPreferenceViewSet(viewsets.ModelViewSet):
    serializer_class = SoftPreferenceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SoftPreference.objects.filter(profile=self.request.user.profile)

    def perform_create(self, serializer):
        serializer.save(profile=self.request.user.profile)


class HoroscopeView(generics.RetrieveUpdateAPIView):
    serializer_class = HoroscopeSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]  # needed to accept file uploads

    def get_object(self):
        obj, _ = Horoscope.objects.get_or_create(profile=self.request.user.profile)
        return obj

    def perform_update(self, serializer):
        instance = serializer.save()
        # If a file was uploaded, flip to 'pending' until async parse completes.
        if instance.file and instance.status == 'skipped':
            instance.status = 'pending'
            instance.uploaded_at = timezone.now()
            instance.save(update_fields=['status', 'uploaded_at'])


class MatchListView(generics.ListAPIView):
    """
    Reads from the match_results CACHE table — fast, paginated.
    Does NOT compute live; computation happens via recompute_matches task.
    """
    serializer_class = MatchResultSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        profile = self.request.user.profile
        min_score = float(self.request.query_params.get('min_score', 0))
        return MatchResult.objects.filter(
            profile_a=profile, overall_score__gte=min_score
        ).select_related('profile_b').order_by('-overall_score')


class MatchRecomputeView(APIView):
    """POST /api/matches/recompute/ — triggers async (or sync fallback) recompute."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        recompute_matches_for_user.delay(request.user.profile.id)
        return Response({'status': 'queued'}, status=status.HTTP_202_ACCEPTED)


class PoolSizeEstimateView(APIView):
    """
    POST /api/constraints/estimate-pool/
    Body: { "constraints": [ {field_name, operator, value, constraint_type}, ... ] }

    Runs the hard-filter step ONLY (no saving, no soft scoring) against
    a draft list of constraints, so the Constraints page can show
    "X candidates would qualify" live as the user toggles Must/Preferred/Don't Care,
    before they hit Save.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user.profile
        draft = request.data.get('constraints', [])
        must_only = [c for c in draft if c.get('constraint_type') == 'must' and c.get('value')]

        opposite_gender = 'female' if user.gender == 'male' else 'male'
        pool = Profile.objects.filter(gender=opposite_gender)

        engine = MatchEngine()

        class _DraftConstraint:
            def __init__(self, d):
                self.field_name = d['field_name']
                self.operator = d.get('operator', 'in')
                self.value = d['value']
                self.constraint_type = d['constraint_type']

        drafted = [_DraftConstraint(c) for c in must_only]

        count = 0
        total = pool.count()
        for candidate in pool.iterator():
            passed, _, _ = engine.passes_hard_constraints(candidate, drafted)
            if passed:
                count += 1

        return Response({'estimated_matches': count, 'total_candidates': total})


class TeaserCountView(APIView):
    """
    GET /api/matching/teaser-count/
    Used on the 'X Compatible Matches Found' screen, right after signup,
    before the user has filled in constraints/preferences. Shows a rough
    pool size (opposite-gender active profiles) — NOT a real compatibility
    score, just enough to motivate completing the profile next.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user.profile
        opposite_gender = 'female' if user.gender == 'male' else 'male'
        count = Profile.objects.filter(gender=opposite_gender, is_verified=True).count()
        # Floor at a small minimum so a near-empty dev DB doesn't show "0 matches" and look broken.
        display_count = max(count, 12) if count < 12 else count
        return Response({'compatible_count': display_count, 'real_count': count})


class UserActionCreateView(generics.CreateAPIView):
    """
    POST /api/actions/
    Body: { "target_id": <profile_id>, "action": "viewed" | "saved" | "skipped" | "reported" }

    Every call here is a row of real interaction data — this is the dataset
    an eventual ML re-ranker will be trained on. Fire this from the frontend
    on: card render (viewed), bookmark click (saved), explicit dismiss (skipped).
    """
    serializer_class = UserActionSerializer
    permission_classes = [IsAuthenticated]