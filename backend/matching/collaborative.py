# matching/collaborative.py
import os
import logging
import joblib
import numpy as np
import scipy.sparse as sp
from django.conf import settings

# Optional CF backend. lightfm cannot be used here: the original package
# fails to build on Python 3.12 (unmaintained since 2020, setup.py breaks
# under modern setuptools), and the community fork lightfm-next segfaults
# reliably on loss='warp' (the loss this module needs for implicit-feedback
# ranking) -- see requirements_addition.txt for the full investigation.
# implicit's BPR model covers the same "rank candidates from implicit
# positive/negative signals" use case without either problem.
try:
    from implicit.bpr import BayesianPersonalizedRanking
    IMPLICIT_AVAILABLE = True
except ImportError:
    BayesianPersonalizedRanking = None
    IMPLICIT_AVAILABLE = False
    logging.warning("implicit not installed. Collaborative filtering disabled.")

from matchmaking.models import TrialInterest, TrialSkip, PersonalInfo

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(
    settings.BASE_DIR,
    'matching',
    'models',
    'cf_model.joblib'
)


def build_interaction_matrix():
    """
    Builds a user-item sparse matrix from TrialInterest (+1) and TrialSkip
    (-1) rows, plus the PersonalInfo id <-> contiguous matrix index mapping
    BPR needs (profile ids are arbitrary DB primary keys, not 0-based).

    Returns (matrix, id_to_index) or None if there's no interaction data yet.
    """
    profile_ids = list(PersonalInfo.objects.values_list('id', flat=True))
    if not profile_ids:
        return None

    id_to_index = {profile_id: idx for idx, profile_id in enumerate(profile_ids)}
    n = len(profile_ids)

    rows, cols, data = [], [], []
    for interest in TrialInterest.objects.all():
        if interest.viewer_id in id_to_index and interest.candidate_id in id_to_index:
            rows.append(id_to_index[interest.viewer_id])
            cols.append(id_to_index[interest.candidate_id])
            data.append(1.0)

    for skip in TrialSkip.objects.all():
        if skip.viewer_id in id_to_index and skip.candidate_id in id_to_index:
            rows.append(id_to_index[skip.viewer_id])
            cols.append(id_to_index[skip.candidate_id])
            data.append(-1.0)

    if not data:
        return None

    matrix = sp.coo_matrix((data, (rows, cols)), shape=(n, n)).tocsr()
    return matrix, id_to_index


class CollaborativeRecommender:

    def __init__(self):
        self.id_to_index = None
        self.model = BayesianPersonalizedRanking(factors=32, iterations=30) if IMPLICIT_AVAILABLE else None

    def train(self):
        if not IMPLICIT_AVAILABLE:
            logger.warning("implicit unavailable. Skipping collaborative training.")
            return False

        data = build_interaction_matrix()
        if not data:
            return False

        matrix, self.id_to_index = data
        self.model.fit(matrix, show_progress=False)
        return True

    def predict_score(self, viewer_profile, candidate_profile):
        # fallback when implicit is unavailable, no trained model yet, or
        # either profile wasn't present at training time (cold start)
        if not IMPLICIT_AVAILABLE or not self.id_to_index:
            return 50.0

        viewer_idx = self.id_to_index.get(viewer_profile.id)
        candidate_idx = self.id_to_index.get(candidate_profile.id)
        if viewer_idx is None or candidate_idx is None:
            return 50.0

        raw_score = float(self.model.user_factors[viewer_idx] @ self.model.item_factors[candidate_idx])
        return float((1 / (1 + np.exp(-raw_score))) * 100)

    def save_model(self):
        if not IMPLICIT_AVAILABLE:
            return False

        os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
        joblib.dump({'model': self.model, 'id_to_index': self.id_to_index}, MODEL_PATH)
        return True

    def load_model(self):
        if not IMPLICIT_AVAILABLE:
            return False

        if not os.path.exists(MODEL_PATH):
            return False

        try:
            payload = joblib.load(MODEL_PATH)
            self.model = payload['model']
            self.id_to_index = payload['id_to_index']
            return True
        except Exception as e:
            logger.error(f"Failed to load CF model: {e}")
            return False
