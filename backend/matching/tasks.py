import logging

from celery import shared_task

from .collaborative import CollaborativeRecommender


logger = logging.getLogger(__name__)


@shared_task
def retrain_matchmaking_model():
    """
    Nightly Celery job.

    Rebuilds the collaborative filtering model using:
    - TrialInterest
    - TrialSkip
    - User profile features

    Saves trained model to disk.
    """

    logger.info(
        "Starting nightly matchmaking model retraining..."
    )

    try:
        recommender = CollaborativeRecommender()

        success = recommender.train()

        if success:
            recommender.save_model()

            logger.info(
                "Matchmaking model retrained and saved successfully."
            )

            return {
                "status": "success",
                "message": "Model retrained successfully"
            }

        else:
            logger.warning(
                "No interaction data found. Model was not retrained."
            )

            return {
                "status": "failed",
                "message": "No interaction data"
            }


    except Exception as e:

        logger.exception(
            f"Model retraining failed: {e}"
        )

        return {
            "status": "error",
            "message": str(e)
        }



@shared_task
def recompute_matches_for_user(user_id):
    """
    Recalculate matchmaking results for one user.

    Triggered when:
    - user updates profile
    - new preferences added
    - new interaction happens
    """

    logger.info(
        f"Starting match recomputation for user {user_id}"
    )

    try:
        from matchmaking.models import PersonalInfo
        from .engine import MatchEngine


        user = PersonalInfo.objects.get(
            id=user_id
        )


        engine = MatchEngine()


        candidates = (
            PersonalInfo.objects
            .exclude(id=user_id)
        )


        matches = []


        for candidate in candidates:

            result = engine.score_pair(
                user,
                candidate
            )


            if result:

                matches.append(
                    {
                        "candidate_id": candidate.id,
                        **result
                    }
                )


        matches.sort(
            key=lambda x: x["overall_score"],
            reverse=True
        )


        logger.info(
            f"Generated {len(matches)} matches for user {user_id}"
        )


        return {
            "status": "success",
            "user_id": user_id,
            "total_matches": len(matches),
            "matches": matches[:50]
        }


    except PersonalInfo.DoesNotExist:

        logger.error(
            f"User {user_id} does not exist"
        )

        return {
            "status": "failed",
            "message": "User not found"
        }


    except Exception as e:

        logger.exception(
            f"Match recomputation failed: {e}"
        )

        return {
            "status": "error",
            "message": str(e)
        }


@shared_task
def recompute_profile_matches(profile_id):
    """
    Recalculate and persist MatchResult rows for one profiles.Profile user,
    using the constraint/preference engine (matching.legacy_engine.MatchEngine),
    which is what that model set was built for -- not MLEliteMatchEngine,
    which targets matchmaking.PersonalInfo instead.

    profiles.MatchListView reads MatchResult as a cache and never computes
    live, so this task is the only thing that populates it. Triggered by
    profiles.views.MatchRecomputeView.
    """
    logger.info(f"Starting profile match recomputation for profile {profile_id}")

    try:
        from profiles.models import Profile, MatchResult
        from .legacy_engine import MatchEngine

        user = Profile.objects.get(id=profile_id)
        engine = MatchEngine()

        opposite_gender = 'female' if user.gender == 'male' else 'male'
        candidates = Profile.objects.filter(gender=opposite_gender).exclude(id=profile_id)

        saved = 0
        for candidate in candidates:
            result = engine.score_pair(user, candidate)
            if not result:
                continue

            MatchResult.objects.update_or_create(
                profile_a=user,
                profile_b=candidate,
                defaults={
                    'hard_constraints_passed': result['hard_constraints_passed'],
                    'hard_constraints_total': result['hard_constraints_total'],
                    'soft_preference_score': result['soft_preference_score'],
                    'horoscope_status': result['horoscope_status'],
                    'horoscope_score': result['horoscope_score'],
                    'overall_score': result['overall_score'],
                }
            )
            saved += 1

        logger.info(f"Saved {saved} MatchResult rows for profile {profile_id}")

        return {
            "status": "success",
            "profile_id": profile_id,
            "total_matches": saved,
        }

    except Exception as e:
        logger.exception(f"Profile match recomputation failed: {e}")

        return {
            "status": "error",
            "message": str(e)
        }