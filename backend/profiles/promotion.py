from profiles.models import Profile, HardConstraint

GENDER_MAP = {'M': 'male', 'F': 'female'}


def promote_personal_info_to_profile(user, personal_info):
    """
    Creates or updates `user`'s profiles.Profile from a matchmaking
    trial record, and links the trial record to the user (so it's
    marked claimed and won't show up as claimable again).

    Returns the resulting Profile instance.
    """
    profile, _created = Profile.objects.update_or_create(
        user=user,
        defaults={
            'source_personal_info': personal_info,
            'full_name': personal_info.preferred_name or f"{user.first_name} {user.last_name}".strip() or user.email,
            'gender': GENDER_MAP.get(personal_info.gender, 'male'),
            'date_of_birth': personal_info.date_of_birth,
            'religion': personal_info.religion or '',
            'caste': personal_info.caste or '',
            'district': personal_info.district or '',
            'province': personal_info.province or '',
            'height_cm': personal_info.height or None,
            'profession_title': personal_info.occupation or '',
            'lifestyle_tags': personal_info.hobbies or [],
            'family_background': personal_info.family_background or '',
        }
    )
    profile.recompute_completion()

    # Link the trial record so it's marked claimed (matchmaking.PersonalInfo.user
    # is already a nullable FK for exactly this purpose) and won't be offered
    # again by the "is this you?" claim check.
    personal_info.user = user
    personal_info.save(update_fields=['user'])

    # Carry over partner preferences as HardConstraint rows, where a
    # sensible mapping exists. Age range becomes a dealbreaker ('must');
    # religion/district preferences become soft ('preferred') since the
    # trial form doesn't distinguish dealbreaker vs. nice-to-have.
    prefs = getattr(personal_info, 'preferences', None)
    if prefs:
        if prefs.min_age or prefs.max_age:
            HardConstraint.objects.update_or_create(
                profile=profile, field_name='age_range',
                defaults={
                    'operator': 'range',
                    'value': {'min': prefs.min_age, 'max': prefs.max_age},
                    'constraint_type': 'must',
                }
            )
        if prefs.preferred_religions:
            HardConstraint.objects.update_or_create(
                profile=profile, field_name='religion',
                defaults={
                    'operator': 'in',
                    'value': {'in': prefs.preferred_religions},
                    'constraint_type': 'preferred',
                }
            )
        if prefs.preferred_districts:
            HardConstraint.objects.update_or_create(
                profile=profile, field_name='district',
                defaults={
                    'operator': 'in',
                    'value': {'in': prefs.preferred_districts},
                    'constraint_type': 'preferred',
                }
            )

    return profile