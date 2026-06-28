from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import WeddingServiceRequest
from .serializers import WeddingServiceRequestSerializer


@api_view(["POST"])
def submit_wedding_request(request):
    serializer = WeddingServiceRequestSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response(
            {
                "message": "Wedding service request submitted successfully."
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)