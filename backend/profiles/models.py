from django.db import models
from django.conf import settings
from django.contrib.postgres.fields import ArrayField

class EducationLevel(models.Model):
    code = models.SmallIntegerField(primary_key=True)
    label = models.CharField(max_length=50)

    def __str__(self):
        return self.label


class Profile(models.Model):
    GENDER_CHOICES = [('male', 'Male'), ('female', 'Female')]

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile')
    # Set when this Profile was promoted from a matchmaking trial record
    # (see profiles/promotion.py's promote_personal_info_to_profile). Null
    # for accounts that never went through the trial flow (e.g. wedding-only
    # signups, or profiles created some other way).
    source_personal_info = models.OneToOneField(
        'matchmaking.PersonalInfo', null=True, blank=True, on_delete=models.SET_NULL, related_name='promoted_profile'
    )
    full_name = models.CharField(max_length=150)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    date_of_birth = models.DateField()
    religion = models.CharField(max_length=50, blank=True)
    caste = models.CharField(max_length=50, blank=True)
    district = models.CharField(max_length=50, blank=True)
    province = models.CharField(max_length=100, blank=True)
    family_background = models.CharField(max_length=100, blank=True)
    expectations = models.TextField(blank=True)
    height_cm = models.SmallIntegerField(null=True, blank=True)
    education_level = models.ForeignKey(EducationLevel, null=True, blank=True, on_delete=models.SET_NULL)
    profession_category = models.CharField(max_length=50, blank=True)
    profession_title = models.CharField(max_length=150, blank=True)
    civil_status = models.CharField(max_length=20, default='single')
    lifestyle_tags = ArrayField(models.CharField(max_length=30), default=list, blank=True)
    personality_vector = ArrayField(models.FloatField(), null=True, blank=True)
    bio = models.TextField(blank=True)
    # Data-URL string (same pattern as vendors.ServicePackage.image) — no
    # separate media/S3 storage wired in yet.
    photo = models.TextField(blank=True, default="")
    profile_completion_pct = models.SmallIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def age(self):
        from datetime import date
        today = date.today()
        return today.year - self.date_of_birth.year - (
            (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
        )

    def recompute_completion(self):
        """Used to drive the 'Complete Profile' banner in the UI."""
        fields = [self.education_level, self.profession_title, self.height_cm, self.lifestyle_tags]
        filled = sum(1 for f in fields if f)
        self.profile_completion_pct = int((filled / len(fields)) * 100)
        self.save(update_fields=['profile_completion_pct'])

    def __str__(self):
        return self.full_name


class HardConstraint(models.Model):
    FIELD_CHOICES = [
        ('religion', 'Religion'), ('caste', 'Caste'), ('age_range', 'Age Range'),
        ('height_range', 'Height'), ('education_min', 'Education'),
        ('profession_category', 'Profession'), ('district', 'District'),
    ]
    OPERATOR_CHOICES = [('equals', 'equals'), ('in', 'in'), ('range', 'range'), ('gte', 'gte')]
    TYPE_CHOICES = [
        ('must', 'Must Match'),       # hard filter — excludes candidates who fail it
        ('preferred', 'Preferred'),   # soft — folded into weighted score with a weight
        ('none', "Don't Care"),       # ignored entirely in matching logic
    ]

    profile = models.ForeignKey(Profile, related_name='hard_constraints', on_delete=models.CASCADE)
    field_name = models.CharField(max_length=50, choices=FIELD_CHOICES)
    operator = models.CharField(max_length=20, choices=OPERATOR_CHOICES)
    value = models.JSONField()
    constraint_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='none')
    weight = models.DecimalField(max_digits=3, decimal_places=2, default=0.50)  # used only when constraint_type='preferred'
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('profile', 'field_name')


class SoftPreference(models.Model):
    ATTRIBUTE_CHOICES = [
        ('personality_compatibility', 'Personality Compatibility'),
        ('education_preference', 'Education Preference'),
        ('career_preference', 'Career Preference'),
        ('lifestyle', 'Lifestyle'),
    ]
    profile = models.ForeignKey(Profile, related_name='soft_preferences', on_delete=models.CASCADE)
    attribute = models.CharField(max_length=50, choices=ATTRIBUTE_CHOICES)
    weight = models.DecimalField(max_digits=3, decimal_places=2, default=0.50)
    target_value = models.JSONField(null=True, blank=True)

    class Meta:
        unique_together = ('profile', 'attribute')


class Horoscope(models.Model):
    STATUS_CHOICES = [('pending', 'Pending'), ('matched', 'Matched'), ('skipped', 'Skipped')]

    profile = models.OneToOneField(Profile, related_name='horoscope', on_delete=models.CASCADE)
    file = models.FileField(upload_to='horoscopes/', null=True, blank=True)
    matching_enabled = models.BooleanField(default=False)
    parsed_data = models.JSONField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='skipped')
    uploaded_at = models.DateTimeField(null=True, blank=True)


class MatchResult(models.Model):
    profile_a = models.ForeignKey(Profile, related_name='matches_from', on_delete=models.CASCADE)
    profile_b = models.ForeignKey(Profile, related_name='matches_to', on_delete=models.CASCADE)
    hard_constraints_passed = models.SmallIntegerField()
    hard_constraints_total = models.SmallIntegerField()
    soft_preference_score = models.DecimalField(max_digits=5, decimal_places=2)
    horoscope_status = models.CharField(max_length=20, default='skipped')
    horoscope_score = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    overall_score = models.DecimalField(max_digits=5, decimal_places=2, db_index=True)
    computed_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('profile_a', 'profile_b')
        ordering = ['-overall_score']


class UserAction(models.Model):
    ACTION_CHOICES = [('saved', 'Saved'), ('viewed', 'Viewed'), ('skipped', 'Skipped'), ('reported', 'Reported')]

    profile = models.ForeignKey(Profile, related_name='actions_taken', on_delete=models.CASCADE)
    target = models.ForeignKey(Profile, related_name='actions_received', on_delete=models.CASCADE)
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('profile', 'target', 'action')


class MatchInterest(models.Model):
    """
    One-directional 'I'm interested' action from one profile toward
    another. Powers the consent -> paid photo unlock -> mutual unlock
    flow used by MatchProfileCard / useMatchInterface on the frontend.
 
    A "mutual match" is NOT stored directly — it's derived: it exists
    once the target accepts this row (status='accepted'). See the
    `mutual` / `contact_unlocked` properties below, which are exactly
    what MatchInterestSerializer exposes to the frontend.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),       # sent, awaiting the target's response
        ('accepted', 'Accepted'),     # target said yes
        ('declined', 'Declined'),     # target said no
        ('withdrawn', 'Withdrawn'),   # initiator recalled it
    ]
 
    initiator = models.ForeignKey(
        Profile, related_name='interests_sent', on_delete=models.CASCADE
    )
    target = models.ForeignKey(
        Profile, related_name='interests_received', on_delete=models.CASCADE
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
 
    # Set once the initiator pays to unlock the TARGET's photo.
    # This is one-directional — it does not unlock the initiator's own
    # photo for the target. Both sides pay independently if they want to
    # see each other's photo before a mutual match is confirmed.
    photo_unlocked = models.BooleanField(default=False)
    photo_payment = models.ForeignKey(
        'payments.Payment', null=True, blank=True, on_delete=models.SET_NULL,
        related_name='unlocked_interest'
    )

    # Mutual "reveal full profile" gate — separate from contact_unlocked
    # (paid chat access) and separate from wedding.CoupleProfile (marriage
    # confirmation). Either side can flip their own flag on any time after
    # chat is unlocked; the profile (real name/photo, exact age/location/
    # profession instead of anonymized ranges) only reveals in Couple Room
    # once BOTH flags are set — same mutual-consent shape as CoupleProfile's
    # propose/confirm, just an earlier, lighter-weight gate.
    initiator_wants_reveal = models.BooleanField(default=False)
    target_wants_reveal = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
 
    class Meta:
        unique_together = ('initiator', 'target')
        db_table = 'profiles_match_interest'
        ordering = ['-created_at']
 
    def __str__(self):
        return f"{self.initiator_id} -> {self.target_id} ({self.status})"
 
    @property
    def mutual(self) -> bool:
        """True once the target has accepted — both sides are now
        interested in each other (the initiator by sending it, the target
        by accepting). A single accepted row is enough; no second,
        independent reciprocal MatchInterest row is required or ever
        created by the UI."""
        return self.status == 'accepted'

    @property
    def contact_unlocked(self) -> bool:
        """Contact details + chat unlock as soon as it's mutual, OR the
        initiator pays to unlock early without waiting on a response."""
        return self.mutual or (self.photo_unlocked and self.status not in ('declined', 'withdrawn'))

    @property
    def profile_revealed(self) -> bool:
        """True once BOTH sides have asked to reveal the full profile —
        this is what actually shows the real name/photo/exact age/location
        in Couple Room (see couple-room's anonymized display), independent
        of contact_unlocked which only gates chat/phone/email."""
        return self.initiator_wants_reveal and self.target_wants_reveal
 