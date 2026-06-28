from rest_framework import serializers
from .models import SurveyWeight, MatchScore
from users.serializers import PublicProfileSerializer
from users.models import User


class SurveyWeightSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurveyWeight
        fields = ('id', 'factor', 'label', 'weight', 'updated_at')
        read_only_fields = ('id', 'updated_at')


class MatchScoreSerializer(serializers.ModelSerializer):
    candidate = PublicProfileSerializer(read_only=True)
    candidate_id = serializers.UUIDField(source='candidate.id', read_only=True)

    class Meta:
        model = MatchScore
        fields = ('id', 'candidate_id', 'candidate', 'overall_score', 'sub_scores', 'reasons', 'suggestions', 'computed_at')
