from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import SeekerProfile, MatchResult, HardConstraints, SoftConstraints, HoroscopeDetails
from .serializers import SeekerProfileSerializer, MatchSuggestionSerializer
from .matching import (
    compute_and_save_matches_for_seeker,
    get_seeker_missing_warnings,
    validate_constraint_completeness
)

class SeekerProfileViewSet(viewsets.ModelViewSet):
    queryset = SeekerProfile.objects.all().order_by('-created_at')
    serializer_class = SeekerProfileSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get', 'patch'], url_path='me')
    def me(self, request):
        """
        GET: returns the logged-in user's own SeekerProfile.
             404s if none exists yet (frontend should show the create form).
        PATCH: updates the logged-in user's own SeekerProfile.
               If none exists yet, creates one instead (first-time setup).
        """
        seeker = SeekerProfile.objects.filter(user=request.user).first()

        if request.method == 'GET':
            if not seeker:
                return Response({'error': 'No seeker profile found for this user'}, status=status.HTTP_404_NOT_FOUND)
            serializer = self.get_serializer(seeker)
            return Response(serializer.data)

        # PATCH: update existing profile, or create a new one on first save
        if seeker:
            serializer = self.get_serializer(seeker, data=request.data, partial=True)
        else:
            serializer = self.get_serializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        if seeker:
            serializer.save()
        else:
            serializer.save(user=request.user)

        return Response(serializer.data, status=status.HTTP_200_OK if seeker else status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def suggestions(self, request, pk=None):
        """
        Calculates and returns the top 10 compatible matches for the profile.
        """
        try:
            seeker = self.get_object()
        except SeekerProfile.DoesNotExist:
            return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)

        matches = compute_and_save_matches_for_seeker(seeker)
        serializer = MatchSuggestionSerializer(matches, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def warnings(self, request, pk=None):
        """
        Identifies missing profile information and constraint warnings.
        """
        try:
            seeker = self.get_object()
        except SeekerProfile.DoesNotExist:
            return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)

        warnings_list = get_seeker_missing_warnings(seeker)
        return Response({'warnings': warnings_list})

    @action(detail=True, methods=['get'])
    def check_completeness(self, request, pk=None):
        """
        WORKFLOW: Check if seeker profile has all required information for matching.
        Returns {
            'is_complete': bool,
            'missing_fields': list of field names
        }
        If incomplete, frontend should prompt user to fill missing info before generating proposals.
        """
        try:
            seeker = self.get_object()
        except SeekerProfile.DoesNotExist:
            return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)

        completeness = validate_constraint_completeness(seeker)
        return Response(completeness)

    @action(detail=True, methods=['post'], url_path='match-status')
    def update_match_status(self, request, pk=None):
        """
        Updates the status of a match (e.g. Accepted, Rejected, Pending).
        Expects:
        {
            "match_id": "<uuid>",
            "status": "Accepted" / "Rejected" / "Pending"
        }
        """
        try:
            seeker = self.get_object()
        except SeekerProfile.DoesNotExist:
            return Response({'error': 'Profile not found'}, status=status.HTTP_404_NOT_FOUND)

        match_id = request.data.get('match_id')
        new_status = request.data.get('status')

        if not match_id or not new_status:
            return Response({'error': 'match_id and status are required'}, status=status.HTTP_400_BAD_REQUEST)

        if new_status not in ['Pending', 'Accepted', 'Rejected']:
            return Response({'error': 'Invalid status. Must be Pending, Accepted, or Rejected'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            match_obj = MatchResult.objects.get(id=match_id)
            if match_obj.seeker_a != seeker and match_obj.seeker_b != seeker:
                return Response({'error': 'Unauthorized to update this match'}, status=status.HTTP_403_FORBIDDEN)

            match_obj.status = new_status
            match_obj.save()
            return Response({'success': True, 'status': match_obj.status})
        except MatchResult.DoesNotExist:
            return Response({'error': 'Match not found'}, status=status.HTTP_404_NOT_FOUND)