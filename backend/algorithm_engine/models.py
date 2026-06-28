import uuid
from django.db import models
from users.models import User


class SurveyWeight(models.Model):
    """
    Editable algorithm weights derived from the 71-respondent survey.
    Admin can retrain these from the admin panel.
    """
    FACTOR_CHOICES = [
        ('religion', 'Religion'),
        ('caste', 'Caste'),
        ('education', 'Education'),
        ('location', 'Location / Distance'),
        ('family_background', 'Family Background'),
        ('horoscope', 'Horoscope'),
        ('lifestyle', 'Lifestyle / Hobbies'),
        ('career', 'Career / Income'),
        ('age', 'Age'),
        ('height', 'Height'),
        ('personality', 'Personality'),
        ('migration', 'Migration Preference'),
    ]
    factor = models.CharField(max_length=30, choices=FACTOR_CHOICES, unique=True)
    weight = models.FloatField(help_text='Weight between 0.0 and 1.0; all weights should sum to 1.0')
    label = models.CharField(max_length=60, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.factor}: {self.weight}"

    @classmethod
    def get_weights(cls):
        """Returns a dict of {factor: weight}. Falls back to defaults if DB is empty."""
        DEFAULTS = {
            'religion': 0.20,
            'caste': 0.12,
            'education': 0.14,
            'location': 0.10,
            'family_background': 0.10,
            'horoscope': 0.10,
            'lifestyle': 0.08,
            'career': 0.08,
            'age': 0.06,
            'height': 0.04,
            'personality': 0.06,
            'migration': 0.02,
        }
        try:
            db_weights = {sw.factor: sw.weight for sw in cls.objects.all()}
            if db_weights:
                return db_weights
        except Exception:
            pass
        return DEFAULTS


class MatchScore(models.Model):
    """Cached compatibility score between two users."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seeker = models.ForeignKey(User, on_delete=models.CASCADE, related_name='computed_scores')
    candidate = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_scores')
    overall_score = models.FloatField()
    sub_scores = models.JSONField(default=dict)
    reasons = models.JSONField(default=list)
    suggestions = models.JSONField(default=list)
    computed_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('seeker', 'candidate')
        ordering = ['-overall_score']

    def __str__(self):
        return f"{self.seeker.email} ↔ {self.candidate.email}: {self.overall_score:.1f}%"
