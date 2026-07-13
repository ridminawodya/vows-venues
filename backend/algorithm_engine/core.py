import logging
import math
from datetime import date

logger = logging.getLogger(__name__)

class EliteMatchmakingEngine:
    """
    High-performance matching engine configured safely with deferred model registry 
    imports to guarantee zero initialization path locks during Django server startup sequences.
    """
    
    def __init__(self, seeker_profile=None):
        self.seeker = seeker_profile

    def calculate_age(self, dob_string_or_date):
        """Helper to safely determine current precise age metrics."""
        if not dob_string_or_date:
            return 0
        if isinstance(dob_string_or_date, str):
            try:
                parsed_date = date.fromisoformat(dob_string_or_date)
            except ValueError:
                return 0
        else:
            parsed_date = dob_string_or_date
            
        today = date.today()
        return today.year - parsed_date.year - ((today.month, today.day) < (parsed_date.month, parsed_date.day))

    def run_matching_pipeline(self, current_seeker):
        """
        Executes a localized cross-join logic processing matrix array metrics 
        against candidate profiles.
        """
        # ── LAZY INLINE IMPORTS (The Safe Solution) ──
        # These are placed strictly inside the execution method so they don't block urls.py
        from matchmaking.models import SeekerProfile
        
        try:
            if not current_seeker:
                return []

            # Determine opposite targeting demographic parameters
            target_gender = "Female" if current_seeker.gender == "Male" else "Male"
            
            # 1. HARD CONSTRAINTS FILTERING STAGE
            # Safely fetch requirements fallback profiles mapping cross-relational filters
            candidates = SeekerProfile.objects.filter(
                gender=target_gender,
                is_active=True
            ).exclude(id=current_seeker.id)
            
            # Access constraints mapping models safely via inverse reverse lookup sets
            hard_rules = getattr(current_seeker, 'hard_constraints', None)
            
            filtered_candidates = []
            for candidate in candidates:
                cand_age = candidate.age if (hasattr(candidate, 'age') and candidate.age) else self.calculate_age(candidate.date_of_birth)
                
                if hard_rules:
                    # Enforce standard mathematical check boundaries
                    if hard_rules.min_age and cand_age < hard_rules.min_age:
                        continue
                    if hard_rules.max_age and cand_age > hard_rules.max_age:
                        continue
                    if hard_rules.min_height and candidate.height and candidate.height < hard_rules.min_height:
                        continue
                    if hard_rules.max_height and candidate.height and candidate.height > hard_rules.max_height:
                        continue
                    
                    # Target list validations matching database lists
                    if hasattr(hard_rules, 'locations') and hard_rules.locations:
                        if candidate.location not in hard_rules.locations:
                            continue
                    if hasattr(hard_rules, 'religions') and hard_rules.religions:
                        if candidate.religion not in hard_rules.religions:
                            continue
                            
                filtered_candidates.append((candidate, cand_age))

            # 2. SOFT CONSTRAINTS SCORING STAGE
            scored_matches = []
            soft_rules = getattr(current_seeker, 'soft_constraints', None)

            for candidate, cand_age in filtered_candidates:
                score = 0.0
                total_weight = 0.0

                if soft_rules:
                    # Location proximity parameters
                    loc_pref = getattr(soft_rules, 'preferred_locations', [])
                    loc_w = getattr(soft_rules, 'location_weight', 1)
                    total_weight += loc_w
                    if candidate.location in loc_pref:
                        score += loc_w

                    # Religion matching configurations
                    rel_pref = getattr(soft_rules, 'preferred_religions', [])
                    rel_w = getattr(soft_rules, 'religion_weight', 1)
                    total_weight += rel_w
                    if candidate.religion in rel_pref:
                        score += rel_w

                    # Educational tiers
                    edu_pref = getattr(soft_rules, 'preferred_educations', [])
                    edu_w = getattr(soft_rules, 'education_weight', 1)
                    total_weight += edu_w
                    if candidate.education in edu_pref:
                        score += edu_w

                # Normalize score calculation values
                final_percentage = (score / total_weight * 100) if total_weight > 0 else 50.0

                scored_matches.append({
                    "candidate": candidate,
                    "age": cand_age,
                    "match_score": round(final_percentage, 1)
                })

            # Sort records deterministically descending by performance weights
            scored_matches.sort(key=lambda x: x["match_score"], reverse=True)
            return scored_matches

        except Exception as pipeline_err:
            logger.error(f"Execution boundary error inside matchmaking engine: {pipeline_err}")
            return []