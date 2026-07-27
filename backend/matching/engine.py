# matching/engine.py
import logging
from .astrology import AdvancedHoroscopeEngine
from .collaborative import CollaborativeRecommender
from matchmaking.models import PartnerPreference

logger = logging.getLogger(__name__)

# Numeric fields compared by normalized distance, weighted by how much a gap
# in each should matter to overall content similarity.
_NUMERIC_FIELDS = {
    # field_name: (typical_range, weight)
    'age': (20.0, 0.35),
    'height': (25.0, 0.15),
}
_CATEGORICAL_FIELDS = {
    # field_name: weight
    'religion': 0.20,
    'caste': 0.10,
    'district': 0.10,
    'occupation': 0.10,
}


class MLEliteMatchEngine:
    def __init__(self):
        self.astro_engine = AdvancedHoroscopeEngine()
        self.cf_recommender = CollaborativeRecommender()

        # Load the latest nightly model
        if not self.cf_recommender.load_model():
            logger.info("CF model not loaded. Relying on Content-Based ML until first Celery run.")

    def calculate_ml_similarity(self, viewer, candidate):
        """
        Content-based similarity in [0, 100] blending normalized numeric
        closeness (age, height) with exact-match on categorical fields
        (religion, caste, district, occupation) plus relative income closeness.
        Each field is compared on its own scale rather than mixed into a
        single cosine similarity, where a large-magnitude field like income
        would otherwise swamp small-magnitude ones like age/height.
        """
        weighted_sum, weight_total = 0.0, 0.0

        for field, (typical_range, weight) in _NUMERIC_FIELDS.items():
            v_val, c_val = getattr(viewer, field, None), getattr(candidate, field, None)
            if v_val is None or c_val is None:
                sim = 0.5  # neutral when data missing, not zero
            else:
                sim = max(0.0, 1.0 - abs(v_val - c_val) / typical_range)
            weighted_sum += sim * weight
            weight_total += weight

        for field, weight in _CATEGORICAL_FIELDS.items():
            v_val, c_val = getattr(viewer, field, None) or '', getattr(candidate, field, None) or ''
            sim = 1.0 if v_val and v_val == c_val else 0.0
            weighted_sum += sim * weight
            weight_total += weight

        v_income = getattr(viewer, 'monthly_income', None)
        c_income = getattr(candidate, 'monthly_income', None)
        income_weight = 0.10
        if not v_income or not c_income:
            income_sim = 0.5
        else:
            income_sim = min(v_income, c_income) / max(v_income, c_income)
        weighted_sum += income_sim * income_weight
        weight_total += income_weight

        if weight_total == 0:
            return 50.0
        return round((weighted_sum / weight_total) * 100, 1)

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
        content_score = self.calculate_ml_similarity(viewer, candidate)
        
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
