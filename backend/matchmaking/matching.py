import datetime
from django.db.models import Q
from .models import SeekerProfile, HardConstraints, SoftConstraints, HoroscopeDetails, MatchResult

# 27 Nakshatras in order
NAKSHATRAS = [
    "Aswini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", 
    "Punarvasu", "Pushya", "Ashlesha", "Magha", "Poorva Phalguni", "Uttara Phalguni",
    "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshta", 
    "Moola", "Poorvashadha", "Uttarashadha", "Shravana", "Dhanishta", "Shatabhisha",
    "Poorva Bhadrapada", "Uttara Bhadrapada", "Revati"
]

# 12 Rasis in order
RASIS = [
    "Mesha", "Vrishabha", "Mithuna", "Kataka", "Simha", "Kanya",
    "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"
]

# Ganas for Nakshatras
GANAS = {
    'Deva': [1, 5, 7, 8, 13, 14, 15, 17, 27],
    'Manusha': [2, 4, 6, 11, 12, 20, 21, 25, 26],
    'Rakshasa': [3, 9, 10, 16, 18, 19, 22, 23, 24]
}

# Animals associated with Nakshatras (for Yoni Porondam)
YONI_ANIMALS = {
    1: "Horse", 2: "Elephant", 3: "Sheep", 4: "Serpent", 5: "Serpent", 
    6: "Dog", 7: "Cat", 8: "Sheep", 9: "Cat", 10: "Rat", 
    11: "Rat", 12: "Cow", 13: "Buffalo", 14: "Tiger", 15: "Buffalo", 
    16: "Tiger", 17: "Deer", 18: "Deer", 19: "Dog", 20: "Monkey", 
    21: "Monkey", 22: "Lion", 23: "Lion", 24: "Horse", 25: "Lion", 
    26: "Cow", 27: "Elephant"
}

# Animal friendliness matrix (for Yoni Porondam score)
# 4 = Very Friendly/Same, 3 = Friendly, 2 = Neutral, 0 = Inimical
YONI_RELATION = {
    ("Horse", "Horse"): 4, ("Elephant", "Elephant"): 4, ("Sheep", "Sheep"): 4,
    ("Serpent", "Serpent"): 4, ("Dog", "Dog"): 4, ("Cat", "Cat"): 4,
    ("Rat", "Rat"): 4, ("Cow", "Cow"): 4, ("Buffalo", "Buffalo"): 4,
    ("Tiger", "Tiger"): 4, ("Deer", "Deer"): 4, ("Monkey", "Monkey"): 4,
    ("Lion", "Lion"): 4,
    # Inimical pairs (score 0)
    ("Horse", "Buffalo"): 0, ("Buffalo", "Horse"): 0,
    ("Elephant", "Lion"): 0, ("Lion", "Elephant"): 0,
    ("Sheep", "Monkey"): 0, ("Monkey", "Sheep"): 0,
    ("Serpent", "Mongoose"): 0, ("Mongoose", "Serpent"): 0,
    ("Dog", "Deer"): 0, ("Deer", "Dog"): 0,
    ("Cat", "Rat"): 0, ("Rat", "Cat"): 0,
    ("Cow", "Tiger"): 0, ("Tiger", "Cow"): 0,
}

# Rasi Lords
RASI_LORDS = {
    "Mesha": "Mars", "Vrischika": "Mars",
    "Vrishabha": "Venus", "Tula": "Venus",
    "Mithuna": "Mercury", "Kanya": "Mercury",
    "Kataka": "Moon",
    "Simha": "Sun",
    "Dhanu": "Jupiter", "Meena": "Jupiter",
    "Makara": "Saturn", "Kumbha": "Saturn"
}

# Lord Friendship: 2 = Friends, 1 = Neutral, 0 = Enemies
LORD_FRIENDSHIP = {
    ("Sun", "Moon"): 2, ("Sun", "Mars"): 2, ("Sun", "Jupiter"): 2,
    ("Moon", "Sun"): 2, ("Moon", "Mercury"): 2,
    ("Mars", "Sun"): 2, ("Mars", "Moon"): 2, ("Mars", "Jupiter"): 2,
    ("Mercury", "Sun"): 2, ("Mercury", "Venus"): 2,
    ("Jupiter", "Sun"): 2, ("Jupiter", "Moon"): 2, ("Jupiter", "Mars"): 2,
    ("Venus", "Mercury"): 2, ("Venus", "Saturn"): 2,
    ("Saturn", "Mercury"): 2, ("Saturn", "Venus"): 2,
    # Standard enemies
    ("Sun", "Saturn"): 0, ("Saturn", "Sun"): 0,
    ("Sun", "Venus"): 0, ("Venus", "Sun"): 0,
    ("Moon", "Venus"): 0, ("Venus", "Moon"): 0,
    ("Mars", "Mercury"): 0, ("Mercury", "Mars"): 0,
}

# Rajju Groups (1-27 stars)
RAJJUS = {
    "Pada": [1, 9, 10, 18, 19, 27],
    "Kati": [2, 8, 11, 17, 20, 26],
    "Udara": [3, 7, 12, 16, 21, 25],
    "Kantha": [4, 6, 13, 15, 22, 24],
    "Siro": [5, 14, 23]
}

# Vedha Pairs (inimical Nakshatras)
VEDHA_PAIRS = [
    (1, 18), (2, 17), (3, 16), (4, 15), (5, 14), (6, 13), (7, 12), (8, 11), (9, 10),
    (19, 27), (20, 26), (21, 25), (22, 24)
]


def evaluate_hard_constraints(profile_a: SeekerProfile, profile_b: SeekerProfile) -> bool:
    """
    Checks if profiles A and B satisfy each other's hard constraints.
    Returns True if both satisfy, False otherwise.
    """
    # 1. Gender check: Seeker profiles must be of different genders (or complementary matching genders).
    # Since this is a traditional matchmaking engine, we match opposite genders.
    if profile_a.gender == profile_b.gender:
        return False

    # 2. Check A's constraints against B's profile
    try:
        hc_a = profile_a.hard_constraints
        b_age = profile_b.age
        
        if hc_a.min_age and b_age < hc_a.min_age:
            return False
        if hc_a.max_age and b_age > hc_a.max_age:
            return False
        if hc_a.min_height and profile_b.height < hc_a.min_height:
            return False
        if hc_a.max_height and profile_b.height > hc_a.max_height:
            return False
        if hc_a.religions and len(hc_a.religions) > 0 and profile_b.religion not in hc_a.religions:
            return False
        if hc_a.castes and len(hc_a.castes) > 0 and profile_b.caste not in hc_a.castes:
            return False
        if hc_a.locations and len(hc_a.locations) > 0 and profile_b.location not in hc_a.locations:
            return False
    except HardConstraints.DoesNotExist:
        # If no constraints are specified, it passes
        pass

    # 3. Check B's constraints against A's profile
    try:
        hc_b = profile_b.hard_constraints
        a_age = profile_a.age
        
        if hc_b.min_age and a_age < hc_b.min_age:
            return False
        if hc_b.max_age and a_age > hc_b.max_age:
            return False
        if hc_b.min_height and profile_a.height < hc_b.min_height:
            return False
        if hc_b.max_height and profile_a.height > hc_b.max_height:
            return False
        if hc_b.religions and len(hc_b.religions) > 0 and profile_a.religion not in hc_b.religions:
            return False
        if hc_b.castes and len(hc_b.castes) > 0 and profile_a.caste not in hc_b.castes:
            return False
        if hc_b.locations and len(hc_b.locations) > 0 and profile_a.location not in hc_b.locations:
            return False
    except HardConstraints.DoesNotExist:
        pass

    return True


def evaluate_soft_score(profile_a: SeekerProfile, profile_b: SeekerProfile) -> float:
    """
    Computes a mutual soft compatibility score in range [0.0, 100.0]
    based on weights and preferences.
    """
    def compute_single_side_score(seeker: SeekerProfile, candidate: SeekerProfile) -> float:
        try:
            sc = seeker.soft_constraints
        except SoftConstraints.DoesNotExist:
            return 100.0 # No preferences means everything is acceptable

        total_weight = 0
        earned_weight = 0

        # Religion preference
        if sc.preferred_religions:
            total_weight += sc.religion_weight
            if candidate.religion in sc.preferred_religions:
                earned_weight += sc.religion_weight

        # Caste preference
        if sc.preferred_castes:
            total_weight += sc.caste_weight
            if candidate.caste in sc.preferred_castes:
                earned_weight += sc.caste_weight

        # Location preference
        if sc.preferred_locations:
            total_weight += sc.location_weight
            if candidate.location in sc.preferred_locations:
                earned_weight += sc.location_weight

        # Education preference
        if sc.preferred_educations:
            total_weight += sc.education_weight
            if candidate.education in sc.preferred_educations:
                earned_weight += sc.education_weight

        # Profession preference
        if sc.preferred_professions:
            total_weight += sc.profession_weight
            if candidate.profession in sc.preferred_professions:
                earned_weight += sc.profession_weight

        # Height preference
        if sc.preferred_min_height or sc.preferred_max_height:
            total_weight += sc.height_weight
            height_ok = True
            if sc.preferred_min_height and candidate.height < sc.preferred_min_height:
                height_ok = False
            if sc.preferred_max_height and candidate.height > sc.preferred_max_height:
                height_ok = False
            if height_ok:
                earned_weight += sc.height_weight

        if total_weight == 0:
            return 100.0
        return (earned_weight / total_weight) * 100.0

    score_a = compute_single_side_score(profile_a, profile_b)
    score_b = compute_single_side_score(profile_b, profile_a)
    return (score_a + score_b) / 2.0


def calculate_porondam_score(horo_a: HoroscopeDetails, horo_b: HoroscopeDetails) -> dict:
    """
    Calculates the 10-Porondam matching points and returns a detail dict.
    horo_a is Bride (Female) and horo_b is Groom (Male). If not distinguishable,
    we assign them consistently.
    Returns: {
        'total_score': float (percentage),
        'points_earned': float,
        'points_max': float,
        'breakdown': dict,
        'warnings': list
    }
    """
    # Determine Nakshatra Indices (1-27)
    star_a_name = horo_a.nakshatra
    star_b_name = horo_b.nakshatra
    rasi_a_name = horo_a.rasi
    rasi_b_name = horo_b.rasi

    # Defaults if missing details
    if star_a_name not in NAKSHATRAS or star_b_name not in NAKSHATRAS or rasi_a_name not in RASIS or rasi_b_name not in RASIS:
        return {'total_score': 0.0, 'points_earned': 0.0, 'points_max': 27.0, 'breakdown': {}, 'warnings': ['Missing astrological data']}

    idx_a = NAKSHATRAS.index(star_a_name) + 1
    idx_b = NAKSHATRAS.index(star_b_name) + 1
    rasi_a_idx = RASIS.index(rasi_a_name)
    rasi_b_idx = RASIS.index(rasi_b_name)

    points_earned = 0.0
    points_max = 27.0  # Sum of max points: Dina (1), Gana (6), Yoni (4), Rashi (7), Vashya (2), Rashyadhipathi (5), Mahendra (1), Stree-Deergha (1)
    breakdown = {}
    warnings = []

    # 1. Dina Porondam (Day Match - Max 1 pt)
    # Count from Bride (idx_a) to Groom (idx_b)
    diff_a_b = (idx_b - idx_a) % 27
    if diff_a_b == 0:
        diff_a_b = 27
    rem_a_b = diff_a_b % 9
    match_a_b = rem_a_b in [2, 4, 6, 8, 0]

    # Count from Groom to Bride
    diff_b_a = (idx_a - idx_b) % 27
    if diff_b_a == 0:
        diff_b_a = 27
    rem_b_a = diff_b_a % 9
    match_b_a = rem_b_a in [2, 4, 6, 8, 0]

    dina_score = 0.0
    if match_a_b and match_b_a:
        dina_score = 1.0
    elif match_a_b or match_b_a:
        dina_score = 0.5
    points_earned += dina_score
    breakdown['Dina'] = {'score': dina_score, 'max': 1.0, 'description': 'Health, longevity, and day compatibility.'}

    # 2. Gana Porondam (Temperament - Max 6 pts)
    gana_a = None
    gana_b = None
    for gana_name, stars in GANAS.items():
        if idx_a in stars:
            gana_a = gana_name
        if idx_b in stars:
            gana_b = gana_name

    gana_score = 0.0
    if gana_a == gana_b:
        gana_score = 6.0
    elif (gana_a == 'Deva' and gana_b == 'Manusha') or (gana_a == 'Manusha' and gana_b == 'Deva'):
        gana_score = 5.0
    elif gana_a == 'Deva' and gana_b == 'Rakshasa':
        gana_score = 1.0
    # Other combinations get 0.0
    points_earned += gana_score
    breakdown['Gana'] = {'score': gana_score, 'max': 6.0, 'description': f'Temperament match: Bride is {gana_a}, Groom is {gana_b}.'}

    # 3. Yoni Porondam (Sexual compatibility - Max 4 pts)
    animal_a = YONI_ANIMALS.get(idx_a, "Neutral")
    animal_b = YONI_ANIMALS.get(idx_b, "Neutral")
    
    yoni_score = 2.0  # Default neutral score
    if animal_a == animal_b:
        yoni_score = 4.0
    elif (animal_a, animal_b) in YONI_RELATION:
        yoni_score = YONI_RELATION[(animal_a, animal_b)]
    elif (animal_b, animal_a) in YONI_RELATION:
        yoni_score = YONI_RELATION[(animal_b, animal_a)]
    else:
        # Default friendly animal score is 3.0, neutral is 2.0. Let's make it 3 if not inimical
        yoni_score = 3.0

    points_earned += yoni_score
    breakdown['Yoni'] = {'score': yoni_score, 'max': 4.0, 'description': f'Physical compatibility ({animal_a} & {animal_b}).'}

    # 4. Rashi Porondam (Moon Sign compatibility - Max 7 pts)
    r_diff = (rasi_b_idx - rasi_a_idx) % 12
    rashi_score = 0.0
    if r_diff == 0:
        rashi_score = 7.0
    elif r_diff == 7:
        rashi_score = 7.0
    elif r_diff in [3, 4, 10]:
        rashi_score = 5.0
    elif r_diff in [2, 5, 8, 9]:
        rashi_score = 3.0
    # 6th/8th (6, 8) and 2nd/12th (1, 11) get 0
    points_earned += rashi_score
    breakdown['Rashi'] = {'score': rashi_score, 'max': 7.0, 'description': f'Moon Sign compatibility: Groom sign is {r_diff} signs from Bride.'}

    # 5. Vashya Porondam (Attraction - Max 2 pts)
    # Simple match based on Rasi elements
    vashya_score = 1.0
    # Mesha - Simha/Vrischika (2), Vrishabha - Kataka/Tula (2), Gemini - Kanya (2), Cancer - Vrischika/Dhanu (2)
    # Let's check compatibility:
    vashya_map = {
        "Mesha": ["Simha", "Vrischika"],
        "Vrishabha": ["Kataka", "Tula"],
        "Mithuna": ["Kanya"],
        "Kataka": ["Vrischika", "Dhanu"],
        "Simha": ["Tula"],
        "Kanya": ["Mithuna", "Meena"],
        "Tula": ["Kanya", "Makara"],
        "Vrischika": ["Vrishabha"],
        "Dhanu": ["Meena"],
        "Makara": ["Mesha", "Kumbha"],
        "Kumbha": ["Mesha"],
        "Meena": ["Makara"]
    }
    if rasi_b_name in vashya_map.get(rasi_a_name, []):
        vashya_score = 2.0
    elif r_diff in [6, 8]:
        vashya_score = 0.0 # Inimical
        
    points_earned += vashya_score
    breakdown['Vashya'] = {'score': vashya_score, 'max': 2.0, 'description': 'Mutual attraction and cooperation.'}

    # 6. Rashyadhipathi Porondam (Rasi Lord friendship - Max 5 pts)
    lord_a = RASI_LORDS.get(rasi_a_name)
    lord_b = RASI_LORDS.get(rasi_b_name)
    lord_score = 3.0 # Default neutral friendship
    
    if lord_a == lord_b:
        lord_score = 5.0
    elif (lord_a, lord_b) in LORD_FRIENDSHIP:
        lord_score = LORD_FRIENDSHIP[(lord_a, lord_b)] * 2.5
    elif (lord_b, lord_a) in LORD_FRIENDSHIP:
        lord_score = LORD_FRIENDSHIP[(lord_b, lord_a)] * 2.5
        
    points_earned += lord_score
    breakdown['Rashyadhipathi'] = {'score': lord_score, 'max': 5.0, 'description': f'Friendship between sign lords ({lord_a} & {lord_b}).'}

    # 7. Mahendra Porondam (Progeny/Family - Max 1 pt)
    # Good if count is 4, 7, 10, 13, 16, 19, 22, 25
    mahendra_ok = (diff_a_b in [4, 7, 10, 13, 16, 19, 22, 25])
    mahendra_score = 1.0 if mahendra_ok else 0.0
    points_earned += mahendra_score
    breakdown['Mahendra'] = {'score': mahendra_score, 'max': 1.0, 'description': 'Well-being, wealth, and family longevity.'}

    # 8. Stree-Deergha Porondam (Wife Prosperity - Max 1 pt)
    # Good if distance from Bride to Groom star is > 13
    stree_ok = (diff_a_b > 13)
    stree_score = 1.0 if stree_ok else 0.0
    points_earned += stree_score
    breakdown['Stree-Deergha'] = {'score': stree_score, 'max': 1.0, 'description': 'Wife protection, health, and happiness.'}

    # 9. Rajju Dosha (Veto check)
    # Crucial. If they fall under same Rajju group, it is highly unfavorable
    rajju_a = None
    rajju_b = None
    for r_group, stars in RAJJUS.items():
        if idx_a in stars:
            rajju_a = r_group
        if idx_b in stars:
            rajju_b = r_group
            
    if rajju_a and rajju_b and rajju_a == rajju_b:
        warnings.append(f"Rajju Dosha detected! Both share the '{rajju_a}' Rajju. Marriage is traditionally discouraged.")
        # Apply a soft penalty to the score rather than hard filter, or flag it clearly.
        # Traditional matching warns but lets user decide. Let's penalize score by 20% of porondam.
        points_earned = max(0.0, points_earned - 5.0)

    # 10. Vedha Dosha (Veto check)
    # Inimical stars
    has_vedha = False
    for pair in VEDHA_PAIRS:
        if (idx_a == pair[0] and idx_b == pair[1]) or (idx_a == pair[1] and idx_b == pair[0]):
            has_vedha = True
            break
            
    if has_vedha:
        warnings.append("Vedha Dosha detected! Birth stars are mutually afflictive, leading to potential discord.")
        points_earned = max(0.0, points_earned - 5.0)

    # Calculate final percentage
    porondam_percentage = (points_earned / points_max) * 100.0
    porondam_percentage = round(min(100.0, max(0.0, porondam_percentage)), 2)

    return {
        'total_score': porondam_percentage,
        'points_earned': round(points_earned, 1),
        'points_max': points_max,
        'breakdown': breakdown,
        'warnings': warnings
    }


def get_seeker_missing_warnings(seeker: SeekerProfile) -> list:
    """
    Checks seeker profile for missing data that impacts matching.
    """
    warnings = []
    
    # Check Profile
    if not seeker.height:
        warnings.append("Your height is not specified, which limits height-based matching.")
    if seeker.caste == 'N/A' or not seeker.caste:
        warnings.append("Your caste is set to N/A. Adding it could improve matching accuracy if you have caste preferences.")
    
    # Check Hard Constraints
    try:
        hc = seeker.hard_constraints
        if not hc.religions and not hc.locations and not hc.castes:
            warnings.append("You have not specified any Hard Constraints (religions, locations, etc.), meaning you will match with all profiles.")
    except HardConstraints.DoesNotExist:
        warnings.append("You have not set up your Hard Constraints criteria.")

    # Check Soft Constraints
    try:
        sc = seeker.soft_constraints
        if not sc.preferred_religions and not sc.preferred_locations and not sc.preferred_educations and not sc.preferred_professions:
            warnings.append("You have not specified any Soft Preferences. Matches will be ranked equally.")
    except SoftConstraints.DoesNotExist:
        warnings.append("You have not configured your Soft Preferences weights and values.")

    # Check Horoscope
    try:
        horo = seeker.horoscope_details
        if not horo.nakshatra or not horo.rasi:
            warnings.append("Select your Nakshatra (Star) and Rasi in the Horoscope tab to enable traditional Porondam matching.")
        elif not horo.is_enabled:
            warnings.append("Traditional Porondam Horoscope compatibility is disabled. Enable it to combine it with your matches.")
    except HoroscopeDetails.DoesNotExist:
        warnings.append("You have not provided your horoscope details. Enter them to see Porondam compatibility scores.")

    return warnings


def validate_constraint_completeness(seeker: SeekerProfile) -> dict:
    """
    WORKFLOW: Check for missing information.
    Returns a dict with:
      - 'is_complete': bool
      - 'missing_fields': list of missing required fields
    Used to trigger "Request Information" step in the workflow.
    """
    missing = []
    
    if not seeker.height or seeker.height == 0:
        missing.append('height')
    if not seeker.caste or seeker.caste == 'N/A':
        missing.append('caste')
    if not seeker.religion or not seeker.religion.strip():
        missing.append('religion')
    if not seeker.location or not seeker.location.strip():
        missing.append('location')
    
    try:
        hc = seeker.hard_constraints
        if not hc.min_age or not hc.max_age:
            missing.append('hard_constraint_age_range')
    except HardConstraints.DoesNotExist:
        missing.append('hard_constraints_config')
    
    return {
        'is_complete': len(missing) == 0,
        'missing_fields': missing
    }


def validate_hard_constraints_detailed(profile_a: SeekerProfile, profile_b: SeekerProfile) -> dict:
    """
    WORKFLOW: Detailed hard constraint validation with reasons.
    Returns a dict:
      - 'passes': bool
      - 'violations': list of constraint violations
      - 'failure_reason': str (if hard constraint fails)
    """
    violations = []
    
    # Gender check
    if profile_a.gender == profile_b.gender:
        violations.append({
            'constraint': 'gender',
            'reason': f'Both profiles are {profile_a.gender}. Matching requires opposite genders.',
            'severity': 'hard'
        })
        return {
            'passes': False,
            'violations': violations,
            'failure_reason': 'Gender mismatch: both profiles are the same gender.'
        }
    
    # Profile A's constraints against Profile B
    try:
        hc_a = profile_a.hard_constraints
        b_age = profile_b.age
        
        if hc_a.min_age and b_age < hc_a.min_age:
            violations.append({
                'constraint': 'age',
                'reason': f'{profile_b.seeker_code} is {b_age}, below minimum {hc_a.min_age}',
                'severity': 'hard'
            })
        if hc_a.max_age and b_age > hc_a.max_age:
            violations.append({
                'constraint': 'age',
                'reason': f'{profile_b.seeker_code} is {b_age}, above maximum {hc_a.max_age}',
                'severity': 'hard'
            })
        if hc_a.min_height and profile_b.height < hc_a.min_height:
            violations.append({
                'constraint': 'height',
                'reason': f'{profile_b.seeker_code} is {profile_b.height}cm, below minimum {hc_a.min_height}cm',
                'severity': 'hard'
            })
        if hc_a.max_height and profile_b.height > hc_a.max_height:
            violations.append({
                'constraint': 'height',
                'reason': f'{profile_b.seeker_code} is {profile_b.height}cm, above maximum {hc_a.max_height}cm',
                'severity': 'hard'
            })
        if hc_a.religions and len(hc_a.religions) > 0 and profile_b.religion not in hc_a.religions:
            violations.append({
                'constraint': 'religion',
                'reason': f'{profile_b.seeker_code} is {profile_b.religion}, not in {hc_a.religions}',
                'severity': 'hard'
            })
        if hc_a.castes and len(hc_a.castes) > 0 and profile_b.caste not in hc_a.castes:
            violations.append({
                'constraint': 'caste',
                'reason': f'{profile_b.seeker_code} is {profile_b.caste}, not in {hc_a.castes}',
                'severity': 'hard'
            })
        if hc_a.locations and len(hc_a.locations) > 0 and profile_b.location not in hc_a.locations:
            violations.append({
                'constraint': 'location',
                'reason': f'{profile_b.seeker_code} is from {profile_b.location}, not in {hc_a.locations}',
                'severity': 'hard'
            })
    except HardConstraints.DoesNotExist:
        pass
    
    # Profile B's constraints against Profile A
    try:
        hc_b = profile_b.hard_constraints
        a_age = profile_a.age
        
        if hc_b.min_age and a_age < hc_b.min_age:
            violations.append({
                'constraint': 'age_reverse',
                'reason': f'{profile_a.seeker_code} is {a_age}, below {profile_b.seeker_code}\'s minimum {hc_b.min_age}',
                'severity': 'hard'
            })
        if hc_b.max_age and a_age > hc_b.max_age:
            violations.append({
                'constraint': 'age_reverse',
                'reason': f'{profile_a.seeker_code} is {a_age}, above {profile_b.seeker_code}\'s maximum {hc_b.max_age}',
                'severity': 'hard'
            })
        if hc_b.min_height and profile_a.height < hc_b.min_height:
            violations.append({
                'constraint': 'height_reverse',
                'reason': f'{profile_a.seeker_code} is {profile_a.height}cm, below {profile_b.seeker_code}\'s minimum {hc_b.min_height}cm',
                'severity': 'hard'
            })
        if hc_b.max_height and profile_a.height > hc_b.max_height:
            violations.append({
                'constraint': 'height_reverse',
                'reason': f'{profile_a.seeker_code} is {profile_a.height}cm, above {profile_b.seeker_code}\'s maximum {hc_b.max_height}cm',
                'severity': 'hard'
            })
        if hc_b.religions and len(hc_b.religions) > 0 and profile_a.religion not in hc_b.religions:
            violations.append({
                'constraint': 'religion_reverse',
                'reason': f'{profile_a.seeker_code} is {profile_a.religion}, not in {profile_b.seeker_code}\'s preferences {hc_b.religions}',
                'severity': 'hard'
            })
        if hc_b.castes and len(hc_b.castes) > 0 and profile_a.caste not in hc_b.castes:
            violations.append({
                'constraint': 'caste_reverse',
                'reason': f'{profile_a.seeker_code} is {profile_a.caste}, not in {profile_b.seeker_code}\'s preferences {hc_b.castes}',
                'severity': 'hard'
            })
        if hc_b.locations and len(hc_b.locations) > 0 and profile_a.location not in hc_b.locations:
            violations.append({
                'constraint': 'location_reverse',
                'reason': f'{profile_a.seeker_code} is from {profile_a.location}, not in {profile_b.seeker_code}\'s preferences {hc_b.locations}',
                'severity': 'hard'
            })
    except HardConstraints.DoesNotExist:
        pass
    
    passes = len(violations) == 0
    failure_reason = None
    if not passes:
        failure_reason = ' | '.join([v['reason'] for v in violations])
    
    return {
        'passes': passes,
        'violations': violations,
        'failure_reason': failure_reason
    }


def compute_and_save_matches_for_seeker(seeker: SeekerProfile) -> list:
    """
    WORKFLOW: Generates all valid matches for a seeker following the proposal workflow.
    
    Steps:
    1. Check for missing information
    2. If info missing, return warnings (frontend will request it)
    3. Evaluate hard constraints for each candidate
    4. If hard constraint fails, mark proposal as failed (skip candidate)
    5. Evaluate soft constraints and horoscope for passing candidates
    6. Generate proposal with scores
    7. Save to MatchResult for user review
    
    Returns list of top 10 proposals sorted by compatibility score.
    """
    if not seeker.is_active:
        return []

    # WORKFLOW STEP 1: Check information completeness
    completeness = validate_constraint_completeness(seeker)
    if not completeness['is_complete']:
        # Return empty results; frontend should show "Request Information" prompt
        return []

    # Find candidates: opposite gender, active, and not oneself
    opposite_gender = 'Female' if seeker.gender == 'Male' else 'Male'
    candidates = SeekerProfile.objects.filter(gender=opposite_gender, is_active=True).exclude(id=seeker.id)
    
    results = []

    # Horoscope detail for seeker
    try:
        horo_a = seeker.horoscope_details
    except HoroscopeDetails.DoesNotExist:
        horo_a = None

    for candidate in candidates:
        # WORKFLOW STEP 2: Validate hard constraints in detail
        hard_validation = validate_hard_constraints_detailed(seeker, candidate)
        
        if not hard_validation['passes']:
            # WORKFLOW STEP 3: Hard constraint failed → Mark proposal as failed, skip
            # Log this for transparency but don't include in results
            continue
        
        # WORKFLOW STEP 4: Hard constraints passed → Evaluate soft constraints
        soft_score = evaluate_soft_score(seeker, candidate)

        # WORKFLOW STEP 5: Evaluate horoscope compatibility (Porondam) if enabled
        try:
            horo_b = candidate.horoscope_details
        except HoroscopeDetails.DoesNotExist:
            horo_b = None

        has_horo_match = False
        porondam_score = 0.0
        porondam_details = None

        if horo_a and horo_b and horo_a.is_enabled and horo_b.is_enabled:
            res = calculate_porondam_score(horo_a, horo_b) if seeker.gender == 'Female' else calculate_porondam_score(horo_b, horo_a)
            porondam_score = res['total_score']
            has_horo_match = True
            porondam_details = res

        # WORKFLOW STEP 6: Merge scores to generate proposal score
        if has_horo_match:
            # 60% Soft Constraints + 40% Horoscope Matching
            final_score = 0.6 * soft_score + 0.4 * porondam_score
        else:
            # 100% Soft constraints
            final_score = soft_score

        final_score = round(min(100.0, max(0.0, final_score)), 2)

        # WORKFLOW STEP 7: Save/Update MatchResult table with proposal
        seeker_first, seeker_second = (seeker, candidate) if seeker.id < candidate.id else (candidate, seeker)
        
        match_obj, created = MatchResult.objects.update_or_create(
            seeker_a=seeker_first,
            seeker_b=seeker_second,
            defaults={'score': final_score}
        )

        # Include comprehensive proposal details
        results.append({
            'profile': candidate,
            'score': final_score,
            'match_id': match_obj.id,
            'status': match_obj.status,
            'soft_score': round(soft_score, 2),
            'porondam': porondam_details,
            'proposal_status': 'approved',  # Hard constraints passed
            'hard_validation': hard_validation
        })

    # Sort results in descending order of score (highest compatibility first)
    results.sort(key=lambda x: x['score'], reverse=True)

    # Return top 10 proposals
    return results[:10]
