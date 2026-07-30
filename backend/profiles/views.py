from rest_framework import viewsets, generics, status
from rest_framework.decorators import action
from django.shortcuts import get_object_or_404
from django.db import models as django_models
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.exceptions import NotFound
from django.db.models import Q
from django.utils import timezone
from profiles.models import Profile, HardConstraint, SoftPreference, Horoscope, MatchResult, MatchInterest
from profiles.serializers import (ProfileSerializer, HardConstraintSerializer, SoftPreferenceSerializer,HoroscopeSerializer, MatchResultSerializer, UserActionSerializer,MatchInterestSerializer, MatchCardSerializer)
from matching.legacy_engine import MatchEngine
from matching.tasks import recompute_profile_matches
from payments.models import Payment


def _get_profile_or_404(user):
    """
    request.user.profile raises RelatedObjectDoesNotExist (uncaught -> 500)
    for accounts that haven't completed matchmaking registration yet (e.g.
    wedding-only signups, or mid-registration). Every view below needs the
    caller to have a Profile row, so surface that as a clean 404 instead.
    """
    try:
        return user.profile
    except Profile.DoesNotExist:
        raise NotFound('Complete your matchmaking profile before accessing this.')

# Mirrors MatchInterest.contact_unlocked (a Python property, so not
# filterable directly) as a DB-level Q so "is this profile currently
# exclusively paired with someone" can be checked in a queryset/exclude.
CONTACT_UNLOCKED_Q = Q(status='accepted') | (Q(photo_unlocked=True) & ~Q(status__in=['declined', 'withdrawn']))


def _exclusively_paired_profile_ids():
    """Profile ids currently in an active (unconfirmed) exclusive Couple
    Room pairing — both the initiator and target side of any MatchInterest
    with contact_unlocked=True. Used to hide paired users from the general
    matchmaking feed and block new interests to/from them, until they
    either confirm (handled separately — confirmed couples are already
    excluded from the feed) or end the match (which sets status='withdrawn',
    clearing contact_unlocked and releasing them back to the pool)."""
    paired = MatchInterest.objects.filter(CONTACT_UNLOCKED_Q)
    ids = set(paired.values_list('initiator_id', flat=True)) | set(paired.values_list('target_id', flat=True))
    return ids


def _actively_connected_profile_ids():
    """Profile ids with ANY live MatchInterest thread — pending, accepted,
    or unlocked, as either initiator or target — with anyone at all.
    Broader than _exclusively_paired_profile_ids (which only covers
    contact_unlocked): once someone has a request out or in flight, whether
    or not it's been answered or paid for, they're no longer offered to
    other people in the general feed. Only declined/withdrawn interests
    release a profile back into circulation."""
    active = MatchInterest.objects.exclude(status__in=['declined', 'withdrawn'])
    ids = set(active.values_list('initiator_id', flat=True)) | set(active.values_list('target_id', flat=True))
    return ids


class ProfileDetailView(generics.RetrieveUpdateAPIView):
    """GET/PATCH the logged-in user's own profile. Drives Profile & completion banner."""
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return _get_profile_or_404(self.request.user)

    def perform_update(self, serializer):
        serializer.save()
        serializer.instance.recompute_completion()


class ProfilePhotoUploadView(APIView):
    """POST /api/profile/photo/ — multipart upload, field name 'photo'.
    Stored as a base64 data URL (same pattern as vendors.ServicePackage.image
    — no separate media/S3 storage wired in yet)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('photo')
        if not file:
            return Response({'error': 'photo file is required'}, status=400)
        import base64
        encoded = base64.b64encode(file.read()).decode('utf-8')
        data_url = f"data:{file.content_type};base64,{encoded}"
        # get_or_create, not request.user.profile — this can now be called
        # right after registration, before the trial-claim promotion flow
        # (promote_personal_info_to_profile) has created the Profile row.
        profile, _ = Profile.objects.get_or_create(user=request.user)
        profile.photo = data_url
        profile.save(update_fields=['photo'])
        return Response({'photo': data_url})


class HardConstraintViewSet(viewsets.ModelViewSet):
    serializer_class = HardConstraintSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return HardConstraint.objects.filter(profile=_get_profile_or_404(self.request.user))

    def perform_create(self, serializer):
        serializer.save(profile=_get_profile_or_404(self.request.user))


class SoftPreferenceViewSet(viewsets.ModelViewSet):
    serializer_class = SoftPreferenceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SoftPreference.objects.filter(profile=_get_profile_or_404(self.request.user))

    def perform_create(self, serializer):
        serializer.save(profile=_get_profile_or_404(self.request.user))


class HoroscopeView(generics.RetrieveUpdateAPIView):
    serializer_class = HoroscopeSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]  # needed to accept file uploads

    def get_object(self):
        obj, _ = Horoscope.objects.get_or_create(profile=_get_profile_or_404(self.request.user))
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
        profile = _get_profile_or_404(self.request.user)
        min_score = float(self.request.query_params.get('min_score', 0))
        return MatchResult.objects.filter(
            profile_a=profile, overall_score__gte=min_score
        ).exclude(
            profile_b__user__couple_profile__status='confirmed'
        ).exclude(
            profile_b__user__partner_couple_profile__status='confirmed'
        ).select_related('profile_b').order_by('-overall_score')


class MatchRecomputeView(APIView):
    """POST /api/matches/recompute/ — triggers async (or sync fallback) recompute."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        recompute_profile_matches.delay(_get_profile_or_404(request.user).id)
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
        user = _get_profile_or_404(request.user)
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
        user = _get_profile_or_404(request.user)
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


def _ensure_conversation(user_a, user_b):
    """
    Creates (or reuses) a messaging.Conversation between two real
    accounts.User instances. Called once a MatchInterest reaches
    contact_unlocked=True, so the Chat page has something real to
    read instead of running its own separate request cycle.
 
    Import is local to avoid a hard dependency if messaging isn't
    installed yet in a given environment.
    """
    from messaging.models import Conversation
    existing = Conversation.objects.filter(participants=user_a).filter(participants=user_b).first()
    if existing:
        return existing.id
    convo = Conversation.objects.create()
    convo.participants.add(user_a, user_b)
    return convo.id
 
 
class MatchCardFeedView(generics.ListAPIView):
    """
    GET /api/cards/
    The feed useMatchInterface.tsx's fetchProfile() actually wants —
    same candidate pool as MatchListView, but reshaped to the flat
    card contract instead of the {candidate, scores...} MatchResult shape.
    """
    serializer_class = MatchCardSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Same "no Profile yet" case MatchInterestViewSet handles below —
        # an account that hasn't completed matchmaking registration simply
        # has no candidates to show, rather than a 404 that reads as a
        # broken page (this is reached from Couple Room whenever there are
        # no mutual matches yet, so it needs to degrade gracefully too).
        me = getattr(self.request.user, 'profile', None)
        if me is None:
            return Profile.objects.none()
        paired_ids = _exclusively_paired_profile_ids()
        # Already exclusively paired (Couple Room, unconfirmed) with
        # someone — no one else should show up until that resolves.
        if me.id in paired_ids:
            return Profile.objects.none()

        # Anyone with a live interest thread going with someone ELSE
        # (pending, accepted, or unlocked) shouldn't be offered here either
        # — only fully declined/withdrawn threads release a profile back
        # into the general pool. `me`'s own outgoing connections are
        # already covered by already_actioned below, so this only ever
        # removes OTHER people's candidates from view.
        connected_ids = _actively_connected_profile_ids() - {me.id}

        opposite_gender = 'female' if me.gender == 'male' else 'male'
        already_actioned = MatchInterest.objects.filter(initiator=me).values_list('target_id', flat=True)
        return Profile.objects.filter(
            gender=opposite_gender, is_verified=True
        ).exclude(id__in=already_actioned).exclude(id=me.id).exclude(
            id__in=paired_ids
        ).exclude(
            id__in=connected_ids
        ).exclude(
            user__couple_profile__status='confirmed'
        ).exclude(
            user__partner_couple_profile__status='confirmed'
        )
 
    def get_serializer_context(self):
        return {'request': self.request}

    def list(self, request, *args, **kwargs):
        # Base ListAPIView leaves the queryset in arbitrary DB order — that
        # meant a 12%-fit candidate and a 95%-fit candidate could show up in
        # either order, with no relationship to how well they actually
        # match. Compatibility itself is already computed correctly (see
        # MatchCardSerializer.get_compatibility), just never used to order
        # the feed — this sorts by that same score, highest first, before
        # pagination slices the page.
        queryset = self.filter_queryset(self.get_queryset())
        serializer_context = self.get_serializer_context()
        ranker = MatchCardSerializer(context=serializer_context)
        candidates = list(queryset)
        candidates.sort(key=ranker.get_compatibility, reverse=True)

        page = self.paginate_queryset(candidates)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(candidates, many=True)
        return Response(serializer.data)


class MatchCardDetailView(generics.RetrieveAPIView):
    """
    GET /api/cards/<id>/
    Fetches one specific candidate's card regardless of the general feed's
    exclusion filter (MatchCardFeedView excludes anyone you've already sent
    a MatchInterest to). Needed so the frontend can keep showing the SAME
    candidate's real details after "I'm Interested" — without this, the
    outstanding-interest candidate would vanish from every future /cards/
    call and the UI would silently start showing a different stranger.
    """
    serializer_class = MatchCardSerializer
    permission_classes = [IsAuthenticated]
    queryset = Profile.objects.all()

    def get_serializer_context(self):
        return {'request': self.request}


class MatchInterestViewSet(viewsets.ModelViewSet):
    """
    /api/matches/interests/                        GET (mine), POST {target}
    /api/matches/interests/<id>/respond/            PATCH {action: accept|decline}
    /api/matches/interests/<id>/withdraw/           POST
    /api/matches/interests/<id>/unlock-photo/       POST
    /api/matches/interests/<id>/status/             GET  (the polling endpoint
                                                     the frontend TODOs already
                                                     reference by this exact path)
    """
    serializer_class = MatchInterestSerializer
    permission_classes = [IsAuthenticated]
 
    def get_queryset(self):
        # Accounts that registered but never went through trial-claim
        # promotion (e.g. wedding-only signups) have no Profile row yet —
        # they simply have no interests, rather than a 500.
        me = getattr(self.request.user, 'profile', None)
        if me is None:
            return MatchInterest.objects.none()
        return MatchInterest.objects.filter(
            django_models.Q(initiator=me) | django_models.Q(target=me)
        )

    def get_serializer_context(self):
        return {'request': self.request}

    def create(self, request, *args, **kwargs):
        me = getattr(request.user, 'profile', None)
        if me is None:
            return Response({'error': 'Complete your matchmaking profile first'}, status=403)
        target_id = request.data.get('target')
        if not target_id:
            return Response({'error': 'target is required'}, status=400)
        if str(target_id) == str(me.id):
            return Response({'error': 'Cannot express interest in yourself'}, status=400)
        target = get_object_or_404(Profile, pk=target_id)
        if target.gender == me.gender:
            return Response({'error': 'Matchmaking only supports opposite-gender interests'}, status=400)

        from wedding.models import CoupleProfile
        if CoupleProfile.objects.filter(
            Q(user__in=[me.user, target.user], status='confirmed') |
            Q(partner_user__in=[me.user, target.user], status='confirmed')
        ).exists():
            return Response({'error': 'Already part of a confirmed couple'}, status=403)

        paired_ids = _exclusively_paired_profile_ids()
        if me.id in paired_ids:
            return Response({'error': 'You are already exclusively matched with someone in Couple Room'}, status=403)
        if target.id in paired_ids:
            return Response({'error': 'This person is already exclusively matched with someone else'}, status=403)

        interest, created = MatchInterest.objects.get_or_create(
            initiator=me, target=target, defaults={'status': 'pending'}
        )
        if not created and interest.status == 'withdrawn':
            # allow re-sending after a withdrawal
            interest.status = 'pending'
            interest.responded_at = None
            interest.save(update_fields=['status', 'responded_at'])
 
        return Response(
            MatchInterestSerializer(interest, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )
 
    @action(detail=True, methods=['patch'])
    def respond(self, request, pk=None):
        interest = self.get_object()
        me = _get_profile_or_404(request.user)
        if interest.target_id != me.id:
            return Response({'error': 'Only the recipient can respond to this request'}, status=403)
        action_value = request.data.get('action')
        if action_value not in ('accept', 'decline'):
            return Response({'error': "action must be 'accept' or 'decline'"}, status=400)

        if action_value == 'accept':
            # Accepting makes this pair mutually exclusive — refuse if
            # either side is already exclusively paired with someone else
            # via a different accepted/unlocked MatchInterest.
            paired_ids = _exclusively_paired_profile_ids()
            if me.id in paired_ids or interest.initiator_id in paired_ids:
                return Response(
                    {'error': 'One of you is already exclusively matched with someone else'},
                    status=403,
                )

        interest.status = 'accepted' if action_value == 'accept' else 'declined'
        interest.responded_at = timezone.now()
        interest.save(update_fields=['status', 'responded_at'])
        return Response(MatchInterestSerializer(interest, context={'request': request}).data)
 
    @action(detail=True, methods=['post'])
    def withdraw(self, request, pk=None):
        interest = self.get_object()
        me = _get_profile_or_404(request.user)
        if interest.initiator_id != me.id:
            return Response({'error': 'Only the initiator can withdraw this request'}, status=403)
        interest.status = 'withdrawn'
        interest.save(update_fields=['status'])
        return Response(MatchInterestSerializer(interest, context={'request': request}).data)

    @action(detail=True, methods=['post'], url_path='end-match')
    def end_match(self, request, pk=None):
        """
        POST /api/matches/interests/<id>/end-match/
        "Not Interested" from inside the Couple Room — unlike `withdraw`,
        either side of a mutual match may end it, since by this point
        both have already accepted. Also clears any pending couple
        proposal between the two so it can't be confirmed after one side
        has walked away.
        """
        interest = self.get_object()
        me = _get_profile_or_404(request.user)
        if me.id not in (interest.initiator_id, interest.target_id):
            return Response({'error': 'Not part of this match'}, status=403)
        interest.status = 'withdrawn'
        interest.responded_at = timezone.now()
        interest.save(update_fields=['status', 'responded_at'])

        from wedding.models import CoupleProfile
        CoupleProfile.objects.filter(
            Q(user=interest.initiator.user, partner_user=interest.target.user) |
            Q(user=interest.target.user, partner_user=interest.initiator.user),
            status='pending',
        ).delete()

        return Response(MatchInterestSerializer(interest, context={'request': request}).data)

    @action(detail=True, methods=['post'], url_path='unlock-photo')
    def unlock_photo(self, request, pk=None):
        """
        Records a Payment and flips photo_unlocked=True, which — per
        MatchInterest.contact_unlocked — opens chat immediately. No
        reciprocal accept from the target is required.
        NOTE: no real payment gateway is wired in yet (matches the
        frontend's PaymentGatewayModal, which is explicitly a UI-only
        simulation). This records the payment as 'completed' directly.
        When a real gateway (e.g. PayHere) is added, this is the exact
        call site to swap for a verified-callback flow.
        """
        interest = self.get_object()
        me = _get_profile_or_404(request.user)
        if interest.initiator_id != me.id:
            return Response({'error': 'Only the initiator can unlock this photo'}, status=403)
        if interest.status in ('declined', 'withdrawn'):
            return Response({'error': 'This request is no longer active'}, status=400)

        data = MatchInterestSerializer(interest, context={'request': request}).data
        if not interest.photo_unlocked:
            # This is the other trigger that flips contact_unlocked (an
            # accept elsewhere already guards this above) — refuse if
            # either side is already exclusively paired with someone else.
            paired_ids = _exclusively_paired_profile_ids()
            if me.id in paired_ids or interest.target_id in paired_ids:
                return Response(
                    {'error': 'One of you is already exclusively matched with someone else'},
                    status=403,
                )
            payment = Payment.objects.create(
                user=request.user,
                purpose='photo_unlock',
                amount_lkr=500,
                gateway_ref=request.data.get('gateway_ref', ''),
                status='completed',
            )
            interest.photo_unlocked = True
            interest.photo_payment = payment
            interest.save(update_fields=['photo_unlocked', 'photo_payment'])
            data = MatchInterestSerializer(interest, context={'request': request}).data

        conversation_id = _ensure_conversation(interest.initiator.user, interest.target.user)
        data['conversation_id'] = str(conversation_id)
        return Response(data)
 
    @action(detail=True, methods=['post'], url_path='request-reveal')
    def request_reveal(self, request, pk=None):
        """
        Either side of a mutual match asks to reveal full profile details
        (real name/photo, exact age/location/profession instead of the
        anonymized Couple Room view) — separate from contact_unlocked
        (paid chat) and from wedding.CoupleProfile (marriage confirmation).
        Sets only the caller's own flag; profile_revealed only flips True
        once both sides have called this.
        """
        interest = self.get_object()
        me = _get_profile_or_404(request.user)
        if me.id not in (interest.initiator_id, interest.target_id):
            return Response({'error': 'Not part of this match'}, status=403)
        if not interest.contact_unlocked:
            return Response({'error': 'Chat must be unlocked before requesting a profile reveal'}, status=400)

        if me.id == interest.initiator_id:
            interest.initiator_wants_reveal = True
            interest.save(update_fields=['initiator_wants_reveal'])
        else:
            interest.target_wants_reveal = True
            interest.save(update_fields=['target_wants_reveal'])

        return Response(MatchInterestSerializer(interest, context={'request': request}).data)

    @action(detail=True, methods=['get'], url_path='status')
    def status_check(self, request, pk=None):
        interest = self.get_object()
        data = MatchInterestSerializer(interest, context={'request': request}).data
        if interest.contact_unlocked:
            conversation_id = _ensure_conversation(interest.initiator.user, interest.target.user)
            data['conversation_id'] = str(conversation_id)
        return Response(data)
 