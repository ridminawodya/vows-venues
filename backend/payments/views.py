from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Payment
from .serializers import PaymentSerializer

class CreatePaymentView(APIView):

    def post(self, request):
        return Response({
            "message": "Payment Created"
        })


class VerifyPaymentView(APIView):

    def post(self, request):
        return Response({
            "message": "Payment Verified"
        })


class PaymentHistoryView(APIView):

    def get(self, request):
        payments = Payment.objects.all()
        serializer = PaymentSerializer(payments, many=True)

        return Response(serializer.data)