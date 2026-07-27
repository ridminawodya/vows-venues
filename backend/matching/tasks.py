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