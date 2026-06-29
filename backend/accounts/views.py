from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import CoupleProfile
from .serializers import CoupleProfileSerializer, CoupleProfileUpdateSerializer


class CoupleProfileDetailView(generics.RetrieveAPIView):
    """GET /api/accounts/profile/<couple_id>/"""
    queryset         = CoupleProfile.objects.select_related("groom")
    serializer_class = CoupleProfileSerializer
    lookup_field     = "couple_id"


class CoupleProfileUpdateView(generics.UpdateAPIView):
    """PATCH /api/accounts/profile/<couple_id>/update/"""
    queryset         = CoupleProfile.objects.all()
    serializer_class = CoupleProfileUpdateSerializer
    lookup_field     = "couple_id"
    http_method_names = ["patch"]

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        # Return full profile
        return Response(CoupleProfileSerializer(instance).data)


class CoupleListView(generics.ListAPIView):
    """GET /api/accounts/couples/  (admin use)"""
    queryset         = CoupleProfile.objects.select_related("groom").order_by("-created_at")
    serializer_class = CoupleProfileSerializer
