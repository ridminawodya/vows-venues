from celery import shared_task
from django.db import transaction
from profiles.models import Profile, MatchResult
from matching.engine import MatchEngine
# matching/tasks.py
from celery import shared_task


@shared_task
def recompute_matches_for_user(profile_id: int):
    """
    Async job: re-run the match engine for one user against the full
    opposite-gender candidate pool, and upsert results into match_results.
    Triggered on: profile save, constraint change, preference change,
    or a periodic Celery beat sweep (e.g. nightly for everyone).
    """
    user = Profile.objects.select_related('education_level').prefetch_related(
        'hard_constraints', 'soft_preferences'
    ).get(id=profile_id)

    opposite_gender = 'female' if user.gender == 'male' else 'male'
    candidate_pool = Profile.objects.filter(gender=opposite_gender).select_related(
        'education_level'
    ).prefetch_related('horoscope')

    engine = MatchEngine()
    results = engine.generate_matches(user, candidate_pool, min_score=0)

    with transaction.atomic():
        MatchResult.objects.filter(profile_a=user).delete()
        MatchResult.objects.bulk_create([
            MatchResult(
                profile_a=user,
                profile_b=r['candidate'],
                hard_constraints_passed=r['hard_constraints_passed'],
                hard_constraints_total=r['hard_constraints_total'],
                soft_preference_score=r['soft_preference_score'],
                horoscope_status=r['horoscope_status'],
                horoscope_score=r['horoscope_score'],
                overall_score=r['overall_score'],
            )
            for r in results
        ])
    return {'profile_id': profile_id, 'matches_computed': len(results)}


@shared_task
def nightly_recompute_all():
    """Celery beat schedule: run this once a day for every active profile."""
    for profile_id in Profile.objects.values_list('id', flat=True):
        recompute_matches_for_user.delay(profile_id)
