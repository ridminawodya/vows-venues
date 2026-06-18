from rest_framework.views import APIView
from rest_framework.response import Response

class DashboardView(APIView):

    def get(self, request):

        return Response({
            "total_bookings": 120,
            "confirmed_bookings": 80,
            "pending_bookings": 20,
            "revenue": 500000
        })