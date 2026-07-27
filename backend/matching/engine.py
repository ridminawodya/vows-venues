# matching/engine.py
import numpy as np
import logging
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import OneHotEncoder
from .astrology import AdvancedHoroscopeEngine
from .collaborative import CollaborativeRecommender
from matchmaking.models import PartnerPreference

logger = logging.getLogger(__name__)

class MLEliteMatchEngine:
    def __init__(self):
        self.astro_engine = AdvancedHoroscopeEngine()
        self.cf_recommender = CollaborativeRecommender()
        self.encoder = OneHotEncoder(handle_unknown='ignore')
        
        # Load the latest nightly model
        if not self.cf_recommender.load_model():
            logger.info("CF model not loaded. Relying on Content-Based ML until first Celery run.")

    def vectorize_profile(self, profile):
        """Creates a numerical feature vector for Content-Based Cosine Similarity."""
        # Using string length as a proxy for robust numerical features for this example
        features = [
            profile.age or 0,
            profile.height or 0,
            profile.monthly_income or 0
        ]
        cats = [[
            profile.religion or '',
            profile.caste or '',
            profile.district or '',
            profile.occupation or ''
        ]]
        
        try:
            # In production, fit this once globally, not per-request
            cat_vector = self.encoder.fit_transform(cats).toarray()[0]
            return np.concatenate([features, cat_vector])
        except Exception:
            return np.array(features)

    def calculate_ml_similarity(self, viewer_vector, candidate_vector):
        if viewer_vector.shape == (0,) or candidate_vector.shape == (0,):
            return 50.0
        v_viewer = viewer_vector.reshape(1, -1)
        v_cand = candidate_vector.reshape(1, -1)
        sim = cosine_similarity(v_viewer, v_cand)[0][0]
        return float(sim * 100)

    def passes_hard_constraints(self, candidate, viewer):
        """Simulates hard gate checks based on PartnerPreference."""
        prefs = PartnerPreference.objects.filter(personal_info=viewer).first()
        if not prefs: return True
        
        if prefs.min_age and candidate.age and candidate.age < prefs.min_age: return False
        if prefs.max_age and candidate.age and candidate.age > prefs.max_age: return False
        if prefs.preferred_religions and candidate.religion not in prefs.preferred_religions: return False
        return True

    def score_pair(self, viewer, candidate):
        if not self.passes_hard_constraints(candidate, viewer):
            return None
            
        # 1. Content-Based (Traits)
        v_vec, c_vec = self.vectorize_profile(viewer), self.vectorize_profile(candidate)
        content_score = self.calculate_ml_similarity(v_vec, c_vec)
        
        # 2. Collaborative Filtering (Behavior)
        cf_score = self.cf_recommender.predict_score(viewer, candidate)
        
        # 3. Astrology (Ephemeris)
        _, v_nak_idx = self.astro_engine.calculate_nakshatra(
            getattr(viewer, 'birth_datetime', None), 
            getattr(viewer, 'birth_lat', 0.0), 
            getattr(viewer, 'birth_lon', 0.0)
        )
        _, c_nak_idx = self.astro_engine.calculate_nakshatra(
            getattr(candidate, 'birth_datetime', None), 
            getattr(candidate, 'birth_lat', 0.0), 
            getattr(candidate, 'birth_lon', 0.0)
        )
        
        male_nak = v_nak_idx if viewer.gender == 'M' else c_nak_idx
        female_nak = c_nak_idx if viewer.gender == 'M' else v_nak_idx
        astro_score = self.astro_engine.calculate_porondam_score(male_nak, female_nak)
        
        # 4. Blender Algorithm
        blended_score = (content_score * 0.40) + (cf_score * 0.30) + (astro_score * 0.30)
        
        return {
            'overall_score': round(blended_score, 1),
            'content_score': round(content_score, 1),
            'cf_score': round(cf_score, 1),
            'astro_score': round(astro_score, 1)
        }


    # Backward compatibility for old imports
MatchEngine = MLEliteMatchEngine
