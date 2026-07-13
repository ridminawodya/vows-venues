def calculate_compatibility(viewer_profile, viewer_pref, candidate_profile, candidate_pref):
    """
    Deterministically computes category matching points.
    Matches viewer's Profile and PartnerPreference models against candidate's models.
    """
    matched_criteria = []
    unmatched_criteria = []

    # ----------------------------------------------------
    # 1. RELIGION COMPATIBILITY (Weight: 20%)
    # ----------------------------------------------------
    religion_points = 0.0
    max_religion_points = 3.0

    if viewer_profile.religion.strip().lower() == candidate_profile.religion.strip().lower():
        religion_points += 1.5
        matched_criteria.append("Same religion")
    else:
        unmatched_criteria.append("Different religion")

    if viewer_profile.caste.strip().lower() == candidate_profile.caste.strip().lower():
        religion_points += 1.0
        matched_criteria.append("Matching caste heritage")
    else:
        unmatched_criteria.append("Different caste background")

    if viewer_profile.horoscope_available and candidate_profile.horoscope_available:
        religion_points += 0.5
        matched_criteria.append("Both horoscopes are available")
    
    religion_score = (religion_points / max_religion_points) * 100.0 if max_religion_points > 0 else 100.0

    # ----------------------------------------------------
    # 2. FAMILY COMPATIBILITY (Weight: 15%)
    # ----------------------------------------------------
    family_points = 0.0
    max_family_points = 2.0

    if viewer_profile.family_background == candidate_profile.family_background:
        family_points += 1.0
        matched_criteria.append(f"Matching family structure ({viewer_profile.family_background})")
    else:
        unmatched_criteria.append("Varying family background values")

    viewer_fam_inc = float(viewer_profile.family_income)
    candidate_fam_inc = float(candidate_profile.family_income)
    max_inc = max(viewer_fam_inc, candidate_fam_inc, 1.0)
    income_divergence = abs(viewer_fam_inc - candidate_fam_inc) / max_inc

    if income_divergence <= 0.35:
        family_points += 1.0
        matched_criteria.append("Comparable family economic status")
    else:
        unmatched_criteria.append("Different family economic classes")

    family_score = (family_points / max_family_points) * 100.0 if max_family_points > 0 else 100.0

    # ----------------------------------------------------
    # 3. LIFESTYLE COMPATIBILITY (Weight: 15%)
    # ----------------------------------------------------
    lifestyle_points = 0.0
    max_lifestyle_points = 4.0

    if viewer_profile.smoking == candidate_profile.smoking:
        lifestyle_points += 1.0
        matched_criteria.append(f"Identical smoking habits ({viewer_profile.smoking})")
    else:
        unmatched_criteria.append("Different smoking habits")

    if viewer_profile.drinking == candidate_profile.drinking:
        lifestyle_points += 1.0
        matched_criteria.append(f"Identical drinking habits ({viewer_profile.drinking})")
    else:
        unmatched_criteria.append("Different drinking habits")

    if viewer_profile.food_preference.strip().lower() == candidate_profile.food_preference.strip().lower():
        lifestyle_points += 1.0
        matched_criteria.append(f"Same dietary choice ({viewer_profile.food_preference})")
    else:
        unmatched_criteria.append("Different dietary choices")

    viewer_langs = set([l.strip().lower() for l in viewer_profile.languages])
    candidate_langs = set([l.strip().lower() for l in candidate_profile.languages])
    common_langs = viewer_langs.intersection(candidate_langs)

    if common_langs:
        lifestyle_points += 1.0
        matched_criteria.append(f"Shared language fluencies: {', '.join(common_langs)}")
    else:
        unmatched_criteria.append("No common languages recorded")

    lifestyle_score = (lifestyle_points / max_lifestyle_points) * 100.0 if max_lifestyle_points > 0 else 100.0

    # ----------------------------------------------------
    # 4. CAREER & EDUCATION (Weight: 15%)
    # ----------------------------------------------------
    career_points = 0.0
    max_career_points = 2.0

    if viewer_profile.highest_qualification.strip().lower() == candidate_profile.highest_qualification.strip().lower():
        career_points += 1.0
        matched_criteria.append(f"Equivalent educational baseline ({viewer_profile.highest_qualification})")
    else:
        unmatched_criteria.append("Different education history levels")

    viewer_income = float(viewer_profile.monthly_income)
    candidate_income = float(candidate_profile.monthly_income)
    income_diff = abs(viewer_income - candidate_income)

    if income_diff < 150000.0:
        career_points += 1.0
        matched_criteria.append("Matching economic range")
    else:
        unmatched_criteria.append("Significant disparity in monthly earnings")

    career_score = (career_points / max_career_points) * 100.0 if max_career_points > 0 else 100.0

    # ----------------------------------------------------
    # 5. PERSONALITY COMPATIBILITY (Weight: 15%)
    # ----------------------------------------------------
    personality_score = 50.0
    if viewer_profile.personality and candidate_profile.personality:
        if viewer_profile.personality.strip().lower() == candidate_profile.personality.strip().lower():
            personality_score = 100.0
            matched_criteria.append(f"Shared personality archetype ({viewer_profile.personality})")
        else:
            unmatched_criteria.append("Different personality traits")

    # ----------------------------------------------------
    # 6. PARTNER PREFERENCE SATISFACTION (Weight: 20%)
    # ----------------------------------------------------
    pref_satisfied = 0.0
    pref_checks = 0.0

    if viewer_pref:
        pref_checks += 1.0
        if viewer_pref.min_age <= candidate_profile.age <= viewer_pref.max_age:
            pref_satisfied += 1.0
            matched_criteria.append("Candidate fits inside your age preference range")
        else:
            unmatched_criteria.append("Candidate age is outside your preferred bracket")

        pref_checks += 1.0
        if viewer_pref.min_height <= candidate_profile.height <= viewer_pref.max_height:
            pref_satisfied += 1.0
            matched_criteria.append("Candidate matches your target height criteria")
        else:
            unmatched_criteria.append("Candidate height is outside your preferences")

        if viewer_pref.preferred_religions:
            pref_checks += 1.0
            pref_rel_low = [r.strip().lower() for r in viewer_pref.preferred_religions]
            if candidate_profile.religion.strip().lower() in pref_rel_low:
                pref_satisfied += 1.0
                matched_criteria.append("Candidate religion fits your targeted requirements")
            else:
                unmatched_criteria.append("Candidate religion is outside your preference rules")

        if viewer_pref.preferred_districts:
            pref_checks += 1.0
            pref_dist_low = [d.strip().lower() for d in viewer_pref.preferred_districts]
            if candidate_profile.district.strip().lower() in pref_dist_low:
                pref_satisfied += 1.0
                matched_criteria.append("Candidate is in one of your preferred districts")
            else:
                unmatched_criteria.append("Candidate location is outside your district preference boundaries")

        if viewer_pref.smoking_acceptable:
            pref_checks += 1.0
            pref_smoke_low = [s.strip().lower() for s in viewer_pref.smoking_acceptable]
            if candidate_profile.smoking.strip().lower() in pref_smoke_low:
                pref_satisfied += 1.0
                matched_criteria.append("Candidate smoking habits match your acceptable parameters")
            else:
                unmatched_criteria.append("Candidate smoking habits mismatch")

    preference_score = (pref_satisfied / pref_checks) * 100.0 if pref_checks > 0 else 100.0

    # ----------------------------------------------------
    # OVERALL COMPATIBILITY MATH (Weighted Rules)
    # ----------------------------------------------------
    overall_score = round(
        (religion_score * 0.20) +
        (family_score * 0.15) +
        (lifestyle_score * 0.15) +
        (career_score * 0.15) +
        (personality_score * 0.15) +
        (preference_score * 0.20)
    )

    return {
        "overallScore": overall_score,
        "religionScore": round(religion_score),
        "familyScore": round(family_score),
        "lifestyleScore": round(lifestyle_score),
        "careerScore": round(career_score),
        "personalityScore": round(personality_score),
        "preferenceSatisfactionScore": round(preference_score),
        "matchedCriteria": matched_criteria,
        "unmatchedCriteria": unmatched_criteria,
    }