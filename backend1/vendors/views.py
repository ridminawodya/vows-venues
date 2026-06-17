from rest_framework.generics import (
    ListAPIView,
    RetrieveUpdateDestroyAPIView
)

from .models import ServiceAgent
from .serializers import ServiceAgentSerializer


class VendorListView(ListAPIView):
    queryset = ServiceAgent.objects.all()
    serializer_class = ServiceAgentSerializer


class VendorDetailView(RetrieveUpdateDestroyAPIView):
    queryset = ServiceAgent.objects.all()
    serializer_class = ServiceAgentSerializer