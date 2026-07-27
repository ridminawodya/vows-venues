# matching/collaborative.py

import os
import logging
import joblib
import numpy as np
from django.conf import settings

# Optional LightFM import
try:
    from lightfm import LightFM
    from lightfm.data import Dataset
    LIGHTFM_AVAILABLE = True
except ImportError:
    LightFM = None
    Dataset = None
    LIGHTFM_AVAILABLE = False
    logging.warning("LightFM not installed. Collaborative filtering disabled.")

from matchmaking.models import TrialInterest, TrialSkip, PersonalInfo

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(
    settings.BASE_DIR,
    'matching',
    'models',
    'lightfm_model.joblib'
)


def extract_features(profile):
    features = [
        f"gender_{profile.gender}",
        f"religion_{profile.religion}",
        f"caste_{profile.caste}",
        f"district_{profile.district}",
        f"occupation_{profile.occupation}"
    ]

    for qual in (profile.highest_qualifications or []):
        features.append(f"edu_{qual}")

    return features


def build_hybrid_dataset():

    if not LIGHTFM_AVAILABLE:
        return None

    profiles = list(PersonalInfo.objects.all())

    user_ids = [p.id for p in profiles]
    item_ids = [p.id for p in profiles]

    all_features = set()

    for profile in profiles:
        all_features.update(extract_features(profile))

    dataset = Dataset()

    dataset.fit(
        users=user_ids,
        items=item_ids,
        user_features=list(all_features),
        item_features=list(all_features)
    )

    interactions_data = []

    for interest in TrialInterest.objects.all():
        interactions_data.append(
            (
                interest.viewer_id,
                interest.candidate_id,
                1.0
            )
        )

    for skip in TrialSkip.objects.all():
        interactions_data.append(
            (
                skip.viewer_id,
                skip.candidate_id,
                -1.0
            )
        )

    if not interactions_data:
        return None

    interactions_matrix, weights_matrix = dataset.build_interactions(
        interactions_data
    )

    feature_tuples = [
        (
            profile.id,
            extract_features(profile)
        )
        for profile in profiles
    ]

    user_features_matrix = dataset.build_user_features(
        feature_tuples
    )

    item_features_matrix = dataset.build_item_features(
        feature_tuples
    )

    return (
        dataset,
        interactions_matrix,
        weights_matrix,
        user_features_matrix,
        item_features_matrix
    )


class CollaborativeRecommender:

    def __init__(self):

        self.dataset = None
        self.user_features = None
        self.item_features = None

        if LIGHTFM_AVAILABLE:
            self.model = LightFM(loss='warp')
        else:
            self.model = None


    def train(self):

        if not LIGHTFM_AVAILABLE:
            logger.warning(
                "LightFM unavailable. Skipping collaborative training."
            )
            return False

        data = build_hybrid_dataset()

        if not data:
            return False

        (
            self.dataset,
            interactions,
            weights,
            self.user_features,
            self.item_features
        ) = data


        self.model.fit(
            interactions,
            sample_weight=weights,
            user_features=self.user_features,
            item_features=self.item_features,
            epochs=30,
            num_threads=2
        )

        return True


    def predict_score(
        self,
        viewer_profile,
        candidate_profile
    ):

        # fallback when LightFM is unavailable
        if not LIGHTFM_AVAILABLE:
            return 50.0


        if not self.dataset:
            return 50.0


        user_mapping = self.dataset.mapping()[0]
        item_mapping = self.dataset.mapping()[2]


        try:
            user_index = user_mapping[viewer_profile.id]

        except KeyError:
            return 50.0


        try:
            item_index = item_mapping[candidate_profile.id]

        except KeyError:
            return 50.0


        raw_score = self.model.predict(
            user_index,
            [item_index],
            user_features=self.user_features,
            item_features=self.item_features
        )[0]


        return (
            1 /
            (1 + np.exp(-raw_score))
        ) * 100



    def save_model(self):

        if not LIGHTFM_AVAILABLE:
            return False


        os.makedirs(
            os.path.dirname(MODEL_PATH),
            exist_ok=True
        )


        joblib.dump(
            {
                'model': self.model,
                'dataset': self.dataset,
                'user_features': self.user_features,
                'item_features': self.item_features
            },
            MODEL_PATH
        )

        return True



    def load_model(self):

        if not LIGHTFM_AVAILABLE:
            return False


        if not os.path.exists(MODEL_PATH):
            return False


        try:

            payload = joblib.load(
                MODEL_PATH
            )


            self.model = payload['model']
            self.dataset = payload['dataset']
            self.user_features = payload['user_features']
            self.item_features = payload['item_features']


            return True


        except Exception as e:

            logger.error(
                f"Failed to load LightFM model: {e}"
            )

            return False