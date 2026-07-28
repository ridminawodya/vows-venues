"""
Constraint/preference matching for profiles.Profile.

Restored from the pre-horoscope-module version of matching/engine.py
(commit 0b4fcbbfc), which was deleted when that file was rewritten into
MLEliteMatchEngine (matchmaking.PersonalInfo-based). Both engines are
needed: profiles/views.py and profiles/serializers.py operate on
profiles.Profile + HardConstraint/SoftPreference, a separate model set
from matchmaking.PersonalInfo + PartnerPreference that MLEliteMatchEngine
targets.
"""
import math
from profiles.models import Profile, HardConstraint, SoftPreference


class MatchEngine:

    # ---- Stage 1: Hard constraints (boolean gate) ----------------------

    def evaluate_constraint(self, candidate: Profile, constraint: HardConstraint) -> bool:
        field, op, val = constraint.field_name, constraint.operator, constraint.value

        if field == 'religion':
            return candidate.religion in val.get('in', [])
        if field == 'caste':
            return candidate.caste in val.get('in', [])
        if field == 'district':
            return candidate.district in val.get('in', [])
        if field == 'age_range':
            if candidate.age is None:
                return False
            return val.get('min', 0) <= candidate.age <= val.get('max', 200)
        if field == 'height_range':
            if not candidate.height_cm:
                return False
            return val.get('min', 0) <= candidate.height_cm <= val.get('max', 999)
        if field == 'education_min':
            if not candidate.education_level:
                return False
            return candidate.education_level.code >= val.get('min_code', 0)
        if field == 'profession_category':
            return candidate.profession_category in val.get('in', [])
        return True  # unknown field types don't block by default

    def passes_hard_constraints(self, candidate: Profile, constraints) -> tuple[bool, int, int]:
        """
        Only constraints marked 'must' can exclude a candidate.
        'preferred' constraints are scored later in score_soft_preferences,
        not here. 'none' constraints are ignored entirely.
        Returns (passed_overall, count_passed_among_must, count_total_must).
        """
        must_constraints = [c for c in constraints if c.constraint_type == 'must']
        total = len(must_constraints)
        passed = 0
        for c in must_constraints:
            if self.evaluate_constraint(candidate, c):
                passed += 1
            else:
                return False, passed, total  # short-circuit: a dealbreaker failed
        return True, passed, total

    # ---- Stage 2: Soft preferences (weighted similarity, 0-100) --------

    def _similarity(self, attribute: str, user: Profile, candidate: Profile, target_value) -> float:
        if attribute == 'personality_compatibility':
            return self._cosine_similarity(user.personality_vector, candidate.personality_vector)

        if attribute == 'education_preference':
            if not (user.education_level and candidate.education_level):
                return 0.5  # neutral when data missing, not zero — avoids punishing incomplete profiles
            diff = abs(user.education_level.code - candidate.education_level.code)
            return max(0.0, 1 - diff / 5)

        if attribute == 'career_preference':
            if target_value and isinstance(target_value, dict):
                wanted = set(target_value.get('categories', []))
                return 1.0 if candidate.profession_category in wanted else 0.3
            return 0.5

        if attribute == 'lifestyle':
            a, b = set(user.lifestyle_tags or []), set(candidate.lifestyle_tags or [])
            if not a or not b:
                return 0.5
            return len(a & b) / len(a | b)  # Jaccard similarity

        return 0.5

    @staticmethod
    def _cosine_similarity(vec_a, vec_b) -> float:
        if not vec_a or not vec_b or len(vec_a) != len(vec_b):
            return 0.5
        dot = sum(a * b for a, b in zip(vec_a, vec_b))
        norm_a = math.sqrt(sum(a * a for a in vec_a))
        norm_b = math.sqrt(sum(b * b for b in vec_b))
        if norm_a == 0 or norm_b == 0:
            return 0.5
        cos = dot / (norm_a * norm_b)
        return (cos + 1) / 2  # map [-1,1] -> [0,1]

    def score_soft_preferences(self, user: Profile, candidate: Profile, preferences, preferred_constraints=None) -> float:
        weighted_sum, weight_total = 0.0, 0.0

        for pref in (preferences or []):
            sim = self._similarity(pref.attribute, user, candidate, pref.target_value)
            w = float(pref.weight)
            weighted_sum += sim * w
            weight_total += w

        # 'preferred' constraint-type fields (religion, district, etc. the user
        # didn't mark as a dealbreaker) also contribute, weighted by their own slider.
        for c in (preferred_constraints or []):
            match = self.evaluate_constraint(candidate, c)
            sim = 1.0 if match else 0.0
            w = float(c.weight)
            weighted_sum += sim * w
            weight_total += w

        if weight_total == 0:
            return 50.0  # neutral default — no prefs set shouldn't tank every match
        return round((weighted_sum / weight_total) * 100, 1)

    # ---- Stage 3: Horoscope (kept separate, never auto-blended) --------

    def get_horoscope_status(self, user: Profile, candidate: Profile) -> tuple[str, float | None]:
        try:
            h_user, h_cand = user.horoscope, candidate.horoscope
        except Exception:
            return 'skipped', None
        if not (h_user.matching_enabled and h_cand.matching_enabled):
            return 'skipped', None
        if not (h_user.parsed_data and h_cand.parsed_data):
            return 'pending', None
        # placeholder for real porondam logic — plug in actual astrology rules here
        score = 75.0
        return 'matched', score

    # ---- Orchestration ---------------------------------------------------

    def score_pair(self, user: Profile, candidate: Profile) -> dict | None:
        constraints = list(user.hard_constraints.all())
        passed, n_passed, n_total = self.passes_hard_constraints(candidate, constraints)
        if not passed:
            return None  # excluded entirely — never shown

        preferred_constraints = [c for c in constraints if c.constraint_type == 'preferred']
        preferences = list(user.soft_preferences.all())
        soft_score = self.score_soft_preferences(user, candidate, preferences, preferred_constraints)
        horo_status, horo_score = self.get_horoscope_status(user, candidate)

        # Horoscope only nudges the overall score if BOTH opted in and it's actually matched.
        overall = soft_score
        if horo_status == 'matched' and horo_score is not None:
            overall = round(soft_score * 0.85 + horo_score * 0.15, 1)

        return {
            'hard_constraints_passed': n_passed,
            'hard_constraints_total': n_total,
            'soft_preference_score': soft_score,
            'horoscope_status': horo_status,
            'horoscope_score': horo_score,
            'overall_score': overall,
        }

    def generate_matches(self, user: Profile, candidate_pool, min_score: float = 0.0):
        results = []
        for candidate in candidate_pool:
            if candidate.id == user.id:
                continue
            scored = self.score_pair(user, candidate)
            if scored and scored['overall_score'] >= min_score:
                results.append({'candidate': candidate, **scored})
        return sorted(results, key=lambda r: r['overall_score'], reverse=True)
