"""
Compatibility Engine — Survey-weighted 12-factor scoring
Survey: 71 respondents, 18–27 yr Sri Lankan university students (~50/50 gender)

Horoscope Porondam logic re-uses constants from matchmaking/matching.py
"""
import math
from .models import SurveyWeight

# ──────────────────────────────────────────────────────────────
# Horoscope constants (mirrors matchmaking/matching.py)
# ──────────────────────────────────────────────────────────────
NAKSHATRAS = [
    "Aswini","Bharani","Krittika","Rohini","Mrigashira","Ardra",
    "Punarvasu","Pushya","Ashlesha","Magha","Poorva Phalguni","Uttara Phalguni",
    "Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshta",
    "Moola","Poorvashadha","Uttarashadha","Shravana","Dhanishta","Shatabhisha",
    "Poorva Bhadrapada","Uttara Bhadrapada","Revati",
]
NAKS_IDX = {n: i+1 for i, n in enumerate(NAKSHATRAS)}

GANAS = {
    'Deva':    [1,5,7,8,13,14,15,17,27],
    'Manusha': [2,4,6,11,12,20,21,25,26],
    'Rakshasa':[3,9,10,16,18,19,22,23,24],
}
NAK_GANA = {}
for g, idxs in GANAS.items():
    for i in idxs:
        NAK_GANA[i] = g

YONI_ANIMALS = {
    1:"Horse",2:"Elephant",3:"Sheep",4:"Serpent",5:"Serpent",
    6:"Dog",7:"Cat",8:"Sheep",9:"Cat",10:"Rat",11:"Rat",12:"Cow",
    13:"Buffalo",14:"Tiger",15:"Buffalo",16:"Tiger",17:"Deer",18:"Deer",
    19:"Dog",20:"Monkey",21:"Monkey",22:"Lion",23:"Lion",24:"Horse",
    25:"Lion",26:"Cow",27:"Elephant",
}
YONI_INIMICAL = {
    frozenset(["Horse","Buffalo"]),frozenset(["Elephant","Lion"]),
    frozenset(["Sheep","Monkey"]),frozenset(["Dog","Deer"]),
    frozenset(["Cat","Rat"]),frozenset(["Cow","Tiger"]),
}

RASI_LORDS = {
    "Mesha":"Mars","Vrischika":"Mars","Vrishabha":"Venus","Tula":"Venus",
    "Mithuna":"Mercury","Kanya":"Mercury","Kataka":"Moon","Simha":"Sun",
    "Dhanu":"Jupiter","Meena":"Jupiter","Makara":"Saturn","Kumbha":"Saturn",
}
LORD_FRIENDS = {
    frozenset(["Sun","Moon"]),frozenset(["Sun","Mars"]),frozenset(["Sun","Jupiter"]),
    frozenset(["Moon","Mercury"]),frozenset(["Mars","Jupiter"]),
    frozenset(["Mercury","Venus"]),frozenset(["Venus","Saturn"]),frozenset(["Saturn","Mercury"]),
}
LORD_ENEMIES = {
    frozenset(["Sun","Saturn"]),frozenset(["Sun","Venus"]),
    frozenset(["Moon","Venus"]),frozenset(["Mars","Mercury"]),
}

# Education ordinal
EDUCATION_LEVELS = {
    'Below O/L':0,'O/L':1,'A/L':2,'Diploma':3,
    'Undergraduate':4,"Bachelor's":5,"Master's":6,'PhD':7,
}
INCOME_LEVELS = {
    '< 30k':0,'30k-60k':1,'60k-100k':2,'100k-200k':3,'200k+':4,
}
PROVINCE_MAP = {
    'Western':'WP','Central':'CP','Southern':'SP','Northern':'NP','Eastern':'EP',
    'North Western':'NWP','North Central':'NCP','Uva':'UP','Sabaragamuwa':'SGP',
}


def _safe_profile(user):
    """Safely get sub-models, returning empty dicts on error."""
    try:
        profile = user.profile
    except Exception:
        profile = None
    try:
        rel = user.religious_details
    except Exception:
        rel = None
    try:
        lifestyle = user.lifestyle_details
    except Exception:
        lifestyle = None
    try:
        family = user.family_details
    except Exception:
        family = None
    try:
        prefs = user.partner_preferences
    except Exception:
        prefs = None
    return profile, rel, lifestyle, family, prefs


class CompatibilityEngine:
    def __init__(self):
        self.weights = SurveyWeight.get_weights()

    # ── Individual factor scorers ──────────────────────────────

    def score_religion(self, pa, pb):
        if not pa.religion or not pb.religion:
            return 0.5
        return 1.0 if pa.religion == pb.religion else 0.0

    def score_caste(self, pa, pb):
        if not pa.caste or not pb.caste:
            return 0.5
        if pa.caste.lower() == pb.caste.lower():
            return 1.0
        if pa.religion and pb.religion and pa.religion == pb.religion:
            return 0.5
        return 0.2

    def score_education(self, pa, pb):
        a_lvl = EDUCATION_LEVELS.get(pa.education, -1)
        b_lvl = EDUCATION_LEVELS.get(pb.education, -1)
        if a_lvl == -1 or b_lvl == -1:
            return 0.5
        diff = abs(a_lvl - b_lvl)
        return max(0.0, 1.0 - diff * 0.18)

    def score_location(self, pa, pb):
        if not pa.district or not pb.district:
            return 0.5
        if pa.district.lower() == pb.district.lower():
            return 1.0
        if pa.province and pb.province and pa.province == pb.province:
            return 0.6
        return 0.2

    def score_family_background(self, fa, fb):
        score = 0.5
        if fa.family_type and fb.family_type:
            score += 0.25 if fa.family_type == fb.family_type else 0
        if fa.family_status and fb.family_status:
            score += 0.25 if fa.family_status == fb.family_status else 0
        return min(1.0, score)

    def score_horoscope(self, ra, rb):
        """Simplified Porondam: Gana + Yoni compatibility (0–1)."""
        if not ra or not rb:
            return 0.5
        if not ra.nakshatra or not rb.nakshatra:
            return 0.5
        a_i = NAKS_IDX.get(ra.nakshatra, 0)
        b_i = NAKS_IDX.get(rb.nakshatra, 0)
        if not a_i or not b_i:
            return 0.5

        total, earned = 0, 0

        # Gana (max 6)
        ga = NAK_GANA.get(a_i, ''); gb = NAK_GANA.get(b_i, '')
        total += 6
        if ga == gb:
            earned += 6
        elif (ga == 'Deva' and gb == 'Manusha') or (ga == 'Manusha' and gb == 'Deva'):
            earned += 4
        elif (ga == 'Deva' and gb == 'Rakshasa') or (ga == 'Rakshasa' and gb == 'Deva'):
            earned += 1

        # Yoni (max 4)
        ya = YONI_ANIMALS.get(a_i, ''); yb = YONI_ANIMALS.get(b_i, '')
        total += 4
        if ya == yb:
            earned += 4
        elif frozenset([ya, yb]) in YONI_INIMICAL:
            earned += 0
        else:
            earned += 2

        # Kuja dosha penalty
        if ra.kuja_dosha == 'Yes' and rb.kuja_dosha != 'Yes':
            earned = max(0, earned - 2)

        return earned / total if total else 0.5

    def score_lifestyle(self, la, lb):
        if not la or not lb:
            return 0.5
        score = 0.0
        count = 0

        # Hobbies Jaccard
        ha = set(la.hobbies or [])
        hb = set(lb.hobbies or [])
        if ha or hb:
            union = ha | hb
            inter = ha & hb
            score += len(inter) / len(union) if union else 0.5
            count += 1

        # Diet
        if la.diet and lb.diet:
            score += 1.0 if la.diet == lb.diet else 0.3
            count += 1

        # Smoking
        if la.smoking and lb.smoking:
            score += 1.0 if la.smoking == lb.smoking else 0.2
            count += 1

        return score / count if count else 0.5

    def score_career(self, pa, pb):
        a_i = INCOME_LEVELS.get(pa.income_range, -1)
        b_i = INCOME_LEVELS.get(pb.income_range, -1)
        if a_i == -1 or b_i == -1:
            return 0.5
        diff = abs(a_i - b_i)
        return max(0.0, 1.0 - diff * 0.22)

    def score_age(self, pa, pb, pref_a=None):
        age_a = pa.age
        age_b = pb.age
        if not age_a or not age_b:
            return 0.5
        diff = abs(age_a - age_b)
        # Check against seeker's preference window
        if pref_a and pref_a.min_age and pref_a.max_age:
            in_window = pref_a.min_age <= age_b <= pref_a.max_age
            return 1.0 if in_window else max(0.0, 0.7 - diff * 0.08)
        return max(0.0, 1.0 - diff * 0.06)

    def score_height(self, pa, pb, pref_a=None):
        if not pa.height or not pb.height:
            return 0.5
        if pref_a and pref_a.min_height and pref_a.max_height:
            in_window = pref_a.min_height <= pb.height <= pref_a.max_height
            return 1.0 if in_window else 0.4
        diff = abs(pa.height - pb.height)
        return max(0.0, 1.0 - diff / 50)

    def score_personality(self, pa, pb):
        ta = set(pa.personality_tags or [])
        tb = set(pb.personality_tags or [])
        if not ta and not tb:
            return 0.5
        union = ta | tb
        inter = ta & tb
        return len(inter) / len(union) if union else 0.5

    def score_migration(self, pa, pb):
        if not pa.migration_intent or not pb.migration_intent:
            return 0.5
        if pa.migration_intent == pb.migration_intent:
            return 1.0
        # Compatible: "Open to Migration" pairs well with almost anything
        compatible_pairs = {
            ('Open to Migration', 'Sri Lanka Only'),
            ('Open to Migration', 'Prefer Migration'),
            ('Sri Lanka Only', 'Open to Migration'),
            ('Prefer Migration', 'Open to Migration'),
        }
        if (pa.migration_intent, pb.migration_intent) in compatible_pairs:
            return 0.7
        return 0.2

    # ── Master scorer ──────────────────────────────────────────

    def compute(self, seeker, candidate):
        """
        Returns {overall, sub_scores, reasons, suggestions}.
        overall is 0–100.
        """
        w = self.weights
        pa, ra, la, fa, pref_a = _safe_profile(seeker)
        pb, rb, lb, fb, pref_b = _safe_profile(candidate)

        sub = {}
        sub['religion']          = self.score_religion(pa, pb) if pa and pb else 0.5
        sub['caste']             = self.score_caste(pa, pb) if pa and pb else 0.5
        sub['education']         = self.score_education(pa, pb) if pa and pb else 0.5
        sub['location']          = self.score_location(pa, pb) if pa and pb else 0.5
        sub['family_background'] = self.score_family_background(fa, fb) if fa and fb else 0.5
        sub['horoscope']         = self.score_horoscope(ra, rb)
        sub['lifestyle']         = self.score_lifestyle(la, lb)
        sub['career']            = self.score_career(pa, pb) if pa and pb else 0.5
        sub['age']               = self.score_age(pa, pb, pref_a) if pa and pb else 0.5
        sub['height']            = self.score_height(pa, pb, pref_a) if pa and pb else 0.5
        sub['personality']       = self.score_personality(pa, pb) if pa and pb else 0.5
        sub['migration']         = self.score_migration(pa, pb) if pa and pb else 0.5

        # Weighted sum
        weighted = sum(sub[factor] * w.get(factor, 0) for factor in sub)
        total_w  = sum(w.get(factor, 0) for factor in sub)
        overall  = round((weighted / total_w) * 100, 1) if total_w else 50.0

        # Human-readable reasons & suggestions
        reasons = []
        suggestions = []
        if sub['religion'] >= 1.0:
            reasons.append("Shared religion — strong cultural foundation")
        elif sub['religion'] < 0.5:
            suggestions.append("Different religions; discuss values alignment")
        if sub['education'] >= 0.8:
            reasons.append("Compatible educational backgrounds")
        if sub['location'] >= 1.0:
            reasons.append("Same district — proximity advantage")
        elif sub['location'] < 0.5:
            suggestions.append("Different regions; discuss future living arrangements")
        if sub['horoscope'] >= 0.7:
            reasons.append("Favourable horoscope compatibility (Porondam)")
        elif sub['horoscope'] < 0.4:
            suggestions.append("Consult an astrologer for detailed Porondam analysis")
        if sub['lifestyle'] >= 0.7:
            reasons.append("Aligned lifestyle and hobbies")
        if sub['caste'] >= 1.0:
            reasons.append("Same caste — traditional compatibility")
        if sub['migration'] < 0.3:
            suggestions.append("Different migration preferences; discuss future plans")

        # Convert sub-scores to percent
        sub_pct = {k: round(v * 100, 1) for k, v in sub.items()}

        return {
            'overall': overall,
            'sub_scores': sub_pct,
            'reasons': reasons,
            'suggestions': suggestions,
        }
