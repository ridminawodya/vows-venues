from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response

from .models import MatrimonialProfile
from .serializers import MatrimonialProfileSerializer


class MatrimonialProfileViewSet(viewsets.ModelViewSet):
    queryset = MatrimonialProfile.objects.all()
    serializer_class = MatrimonialProfileSerializer

    @action(
        detail=False,
        methods=["patch"],
        url_path="me/update-picture",
        parser_classes=[MultiPartParser, FormParser],
    )
    def update_picture(self, request):
        profile = MatrimonialProfile.objects.first()

        if not profile:
            return Response(
                {"error": "No profile found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if "profile_picture" not in request.FILES:
            return Response(
                {"error": "No image uploaded."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        profile.profile_picture = request.FILES["profile_picture"]
        profile.save()

        return Response(
            {
                "message": "Profile picture updated successfully.",
                "profile_picture": request.build_absolute_uri(
                    profile.profile_picture.url
                ),
            }
        )