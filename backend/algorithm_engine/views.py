from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from django.db.models import Q
from users.models import User, Interaction
from .models import MatchScore, SurveyWeight
from .engine import CompatibilityEngine
from .serializers import MatchScoreSerializer, SurveyWeightSerializer


def get_opposite_gender(gender):
    if gender == 'Male':
        return 'Female'
    if gender == 'Female':
        return 'Male'
    return None


class SuggestionsView(APIView):
    """GET /api/matches/suggestions/ — top-10 compatibility suggestions."""

    def get(self, request):
        seeker = request.user
        try:
            seeker_profile = seeker.profile
        except Exception:
            return Response({'error': 'Complete your profile first.'}, status=400)

        opposite = get_opposite_gender(seeker_profile.gender)
        candidates_qs = User.objects.select_related(
            'profile', 'religious_details', 'lifestyle_details', 'family_details', 'partner_preferences'
        ).exclude(id=seeker.id)

        if opposite:
            candidates_qs = candidates_qs.filter(profile__gender=opposite)

        engine = CompatibilityEngine()
        results = []

        for candidate in candidates_qs[:100]:  # limit for performance
            result = engine.compute(seeker, candidate)
            obj, _ = MatchScore.objects.update_or_create(
                seeker=seeker,
                candidate=candidate,
                defaults={
                    'overall_score': result['overall'],
                    'sub_scores': result['sub_scores'],
                    'reasons': result['reasons'],
                    'suggestions': result['suggestions'],
                }
            )
            results.append(obj)

        top = sorted(results, key=lambda x: x.overall_score, reverse=True)[:10]
        return Response(MatchScoreSerializer(top, many=True).data)


class CompatibilityDetailView(APIView):
    """GET /api/matches/<id>/compatibility/ — detailed score for a specific user."""

    def get(self, request, pk):
        try:
            candidate = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=404)

        engine = CompatibilityEngine()
        result = engine.compute(request.user, candidate)
        return Response(result)


class LikeView(APIView):
    """POST /api/matches/<id>/like/ — send interest to another user."""

    def post(self, request, pk):
        try:
            receiver = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=404)

        if receiver == request.user:
            return Response({'error': 'Cannot like yourself.'}, status=400)

        interaction, created = Interaction.objects.get_or_create(
            sender=request.user,
            receiver=receiver,
            interaction_type='like',
        )
        if not created:
            interaction.delete()
            return Response({'liked': False, 'detail': 'Interest withdrawn.'})

        # Create notification
        try:
            from notifications_app.models import Notification
            Notification.objects.create(
                user=receiver,
                notification_type='like',
                title='New Interest!',
                body=f'Someone has expressed interest in your profile.',
                related_user=request.user,
            )
        except Exception:
            pass

        return Response({'liked': True, 'detail': 'Interest sent.'}, status=status.HTTP_201_CREATED)


class ShortlistView(APIView):
    """POST/DELETE /api/matches/<id>/shortlist/ — bookmark a profile."""

    def post(self, request, pk):
        try:
            receiver = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=404)
        interaction, created = Interaction.objects.get_or_create(
            sender=request.user,
            receiver=receiver,
            interaction_type='shortlist',
        )
        return Response({'shortlisted': True}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    def delete(self, request, pk):
        Interaction.objects.filter(
            sender=request.user,
            receiver_id=pk,
            interaction_type='shortlist',
        ).delete()
        return Response({'shortlisted': False})


class ShortlistListView(APIView):
    """GET /api/matches/shortlisted/ — list all bookmarked profiles."""

    def get(self, request):
        interactions = Interaction.objects.filter(
            sender=request.user,
            interaction_type='shortlist',
        ).select_related('receiver')
        from users.serializers import PublicProfileSerializer
        data = []
        for i in interactions:
            user_data = PublicProfileSerializer(i.receiver).data
            data.append(user_data)
        return Response(data)


class SearchView(APIView):
    """GET /api/search/?religion=Buddhist&age_min=22&age_max=28&..."""

    def get(self, request):
        qs = User.objects.select_related('profile', 'religious_details').exclude(id=request.user.id)

        religion = request.query_params.get('religion')
        if religion:
            qs = qs.filter(profile__religion=religion)

        caste = request.query_params.get('caste')
        if caste:
            qs = qs.filter(profile__caste__icontains=caste)

        district = request.query_params.get('district')
        if district:
            qs = qs.filter(profile__district__icontains=district)

        education = request.query_params.get('education')
        if education:
            qs = qs.filter(profile__education=education)

        gender = request.query_params.get('gender')
        if gender:
            qs = qs.filter(profile__gender=gender)

        age_min = request.query_params.get('age_min')
        age_max = request.query_params.get('age_max')
        if age_min or age_max:
            import datetime
            today = datetime.date.today()
            if age_max:
                dob_min = today.replace(year=today.year - int(age_max))
                qs = qs.filter(profile__date_of_birth__gte=dob_min)
            if age_min:
                dob_max = today.replace(year=today.year - int(age_min))
                qs = qs.filter(profile__date_of_birth__lte=dob_max)

        from users.serializers import PublicProfileSerializer
        return Response(PublicProfileSerializer(qs[:50], many=True).data)


class SurveyWeightListView(APIView):
    """GET/PATCH /api/admin-panel/weights/ — view/edit algorithm weights (admin only)."""
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        weights = SurveyWeight.objects.all().order_by('factor')
        if not weights.exists():
            # Seed defaults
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
            weights = SurveyWeight.objects.all().order_by('factor')
        return Response(SurveyWeightSerializer(weights, many=True).data)

    def patch(self, request):
        """Expects: [{"factor": "religion", "weight": 0.20}, ...]"""
        updates = request.data
        if not isinstance(updates, list):
            return Response({'error': 'Expected a list of {factor, weight}.'}, status=400)
        for item in updates:
            factor = item.get('factor')
            weight = item.get('weight')
            if factor is None or weight is None:
                continue
            SurveyWeight.objects.filter(factor=factor).update(weight=float(weight))
        weights = SurveyWeight.objects.all().order_by('factor')
        return Response(SurveyWeightSerializer(weights, many=True).data)
