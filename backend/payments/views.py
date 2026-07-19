from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Payment
from .serializers import PaymentSerializer, PaymentHistorySerializer
 
 
class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['status', 'purpose', 'booking']
    ordering_fields = ['created_at', 'amount_lkr']
    ordering = ['-created_at']
 
    def get_queryset(self):
        if self.request.user.is_staff:
            return Payment.objects.all()
        return Payment.objects.filter(user=self.request.user)
 
    def perform_create(self, serializer):
        serializer.save(user=self.request.user, status='pending')
 
    @action(detail=True, methods=['POST'], url_path='verify', permission_classes=[IsAuthenticated])
    def verify(self, request, pk=None):
        """
        POST /api/payments/<id>/verify/
        TODO: replace this stub with a real gateway verification call
        (e.g. PayHere) once one is integrated. Until then this simply
        marks the payment completed, mirroring the frontend's simulated
        PaymentGatewayModal.
        """
        payment = self.get_object()
        payment.status = 'completed'
        payment.gateway_ref = request.data.get('transaction_id', payment.gateway_ref)
        payment.save(update_fields=['status', 'gateway_ref'])
        return Response({'status': 'success', 'payment': PaymentSerializer(payment).data})
 
    @action(detail=False, methods=['GET'], url_path='history', permission_classes=[IsAuthenticated])
    def history(self, request):
        qs = Payment.objects.filter(user=request.user).order_by('-created_at')
        status_filter = request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        page = self.paginate_queryset(qs)
        if page is not None:
            return self.get_paginated_response(PaymentHistorySerializer(page, many=True).data)
        return Response({'status': 'success', 'count': qs.count(), 'data': PaymentHistorySerializer(qs, many=True).data})
 
    @action(detail=True, methods=['POST'], url_path='refund', permission_classes=[IsAuthenticated])
    def refund(self, request, pk=None):
        """
        TODO: replace with a real gateway refund call once a gateway
        is integrated. For now this just flags the payment as refunded
        so the rest of the system (e.g. photo re-lock logic, if you
        want that later) has something to key off.
        """
        payment = self.get_object()
        if payment.user != request.user and not request.user.is_staff:
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
        if payment.status != 'completed':
            return Response(
                {'status': 'error', 'message': f'Cannot refund a payment with status: {payment.status}'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        payment.status = 'refunded'
        payment.save(update_fields=['status'])
        return Response({'status': 'success', 'payment': PaymentSerializer(payment).data})
 
    def get_serializer_class(self):
        if self.action == 'history':
            return PaymentHistorySerializer
        return PaymentSerializer