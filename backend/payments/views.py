# payments/views.py (Refactored)
"""
Payment API ViewSet

Endpoints:
  POST   /api/v1/payments/               → create (initiate payment)
  GET    /api/v1/payments/               → list (all payments)
  GET    /api/v1/payments/{id}/          → retrieve (single payment)
  POST   /api/v1/payments/{id}/verify/   → verify (custom action)
  GET    /api/v1/payments/history/       → history (custom action)
  PATCH  /api/v1/payments/{id}/          → partial_update (update status)
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Payment
from .serializers import PaymentSerializer, PaymentHistorySerializer


class PaymentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Payment management.
    
    Supports:
    - Create payments (initiate transaction)
    - Verify payments (webhook/callback)
    - View payment history
    - Update payment status
    """
    
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['status', 'booking', 'user']
    search_fields = ['transaction_id', 'booking__id']
    ordering_fields = ['created_at', 'amount']
    ordering = ['-created_at']

    def perform_create(self, serializer):
        """Auto-assign current user to payment."""
        serializer.save(user=self.request.user)

    @action(
        detail=True,
        methods=['POST'],
        url_path='verify',
        permission_classes=[IsAuthenticated]
    )
    def verify(self, request, pk=None):
        """
        Verify a payment transaction.
        
        POST /api/v1/payments/{id}/verify/
        
        Body (optional):
        {
            "transaction_id": "TXN123456",
            "metadata": {...}
        }
        """
        payment = self.get_object()
        
        try:
            # Call payment gateway to verify
            # Example: Stripe, PayPal, etc.
            is_verified = payment.verify_with_gateway(
                request.data.get('transaction_id'),
                request.data.get('metadata', {})
            )
            
            if is_verified:
                payment.status = 'completed'
                payment.save()
                return Response(
                    {
                        'status': 'success',
                        'message': 'Payment verified successfully',
                        'payment': PaymentSerializer(payment).data
                    },
                    status=status.HTTP_200_OK
                )
            else:
                return Response(
                    {
                        'status': 'error',
                        'message': 'Payment verification failed'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        except Exception as e:
            return Response(
                {
                    'status': 'error',
                    'message': f'Verification error: {str(e)}'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(
        detail=False,
        methods=['GET'],
        url_path='history',
        permission_classes=[IsAuthenticated]
    )
    def history(self, request):
        """
        Get current user's payment history.
        
        GET /api/v1/payments/history/
        Query params:
        - ?limit=10
        - ?offset=0
        - ?status=completed|pending|failed
        """
        # Filter payments for current user
        user_payments = Payment.objects.filter(user=request.user).order_by('-created_at')
        
        # Optional: filter by status
        status_filter = request.query_params.get('status')
        if status_filter:
            user_payments = user_payments.filter(status=status_filter)
        
        # Pagination
        page = self.paginate_queryset(user_payments)
        if page is not None:
            serializer = PaymentHistorySerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = PaymentHistorySerializer(user_payments, many=True)
        return Response(
            {
                'status': 'success',
                'count': len(user_payments),
                'data': serializer.data
            }
        )

    @action(
        detail=True,
        methods=['POST'],
        url_path='refund',
        permission_classes=[IsAuthenticated]
    )
    def refund(self, request, pk=None):
        """
        Refund a completed payment.
        
        POST /api/v1/payments/{id}/refund/
        
        Body (optional):
        {
            "amount": 50000,  # Partial refund
            "reason": "Customer requested cancellation"
        }
        """
        payment = self.get_object()
        
        # Check permissions: only user or staff can refund
        if payment.user != request.user and not request.user.is_staff:
            return Response(
                {'error': 'Permission denied'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if payment.status != 'completed':
            return Response(
                {
                    'status': 'error',
                    'message': f'Cannot refund payment with status: {payment.status}'
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            refund_amount = request.data.get('amount', payment.amount)
            reason = request.data.get('reason', 'No reason provided')
            
            # Process refund
            refund = payment.create_refund(refund_amount, reason)
            
            return Response(
                {
                    'status': 'success',
                    'message': 'Refund processed',
                    'refund': {
                        'id': refund.id,
                        'amount': refund.amount,
                        'status': refund.status,
                        'created_at': refund.created_at
                    }
                },
                status=status.HTTP_200_OK
            )
        
        except Exception as e:
            return Response(
                {
                    'status': 'error',
                    'message': f'Refund failed: {str(e)}'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def get_serializer_class(self):
        """Use different serializer for custom actions."""
        if self.action == 'history':
            return PaymentHistorySerializer
        return PaymentSerializer

    def get_queryset(self):
        """
        Filter payments based on user role:
        - Regular users: only their own payments
        - Staff: all payments
        """
        if self.request.user.is_staff:
            return Payment.objects.all()
        return Payment.objects.filter(user=self.request.user)