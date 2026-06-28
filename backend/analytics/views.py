from rest_framework.views import APIView
from rest_framework.response import Response

from bookings.models import Booking

try:
    from users.models import User
except ImportError:
    User = None


class DashboardView(APIView):

    def get(self, request):

        total_users = User.objects.count() if User else 0

        return Response({
            "total_users": total_users,
            "pending_bookings": Booking.objects.filter(
                status="pending"
            ).count(),
            "total_bookings": Booking.objects.count(),
            "confirmed_bookings": Booking.objects.filter(
                status="confirmed"
            ).count(),
            "revenue": 0
        })