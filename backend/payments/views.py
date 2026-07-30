from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Payment
from .serializers import PaymentSerializer, PaymentHistorySerializer, PayoutSerializer
 
 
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


class RecordProfileUnlockPaymentView(APIView):
    """POST /api/payments/record-profile-unlock/  { gateway_ref? }
    Records the Rs. 750 "Unlock Profile" payment (see
    proposal_consent/ProfileRequestsPanel.tsx) as a real Payment row so it
    counts toward system revenue and shows up in the admin reports — that
    flow used to only flip local UI state with nothing persisted server-side.
    No vendor/commission split: unlike an engagement advance/balance, there's
    no vendor on the other end of a profile unlock, so the whole amount is
    platform revenue (see engagements.views.AdminSummaryView, which treats
    every no-engagement completed Payment's amount_lkr the same way)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        payment = Payment.objects.create(
            user=request.user,
            purpose='profile_unlock',
            amount_lkr=750,
            gateway_ref=request.data.get('gateway_ref', ''),
            status='completed',
        )
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


def _require_payout_staff(request):
    if getattr(request.user, 'role', None) not in ('subadmin', 'admin'):
        from rest_framework.exceptions import PermissionDenied
        raise PermissionDenied("Only admin/subadmin can manage payouts.")


class PayoutListView(APIView):
    """GET /api/payments/payouts/?status=held|released (default held)
    Escrow rows tied to a real engagement — this is where a subadmin sees
    what's owed to vendors and releases it."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        _require_payout_staff(request)
        status_filter = request.query_params.get('status', 'held')
        qs = Payment.objects.filter(engagement__isnull=False).select_related(
            'engagement__agent', 'engagement__category', 'engagement__couple__user_one', 'engagement__couple__user_two', 'released_by',
        ).order_by('-created_at')
        if status_filter in ('held', 'released'):
            qs = qs.filter(payout_status=status_filter)
        return Response(PayoutSerializer(qs, many=True).data)


class PayoutReleaseView(APIView):
    """POST /api/payments/payouts/<pk>/release/ — subadmin/admin only."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        _require_payout_staff(request)
        payment = get_object_or_404(Payment, pk=pk, engagement__isnull=False)
        if payment.payout_status == 'released':
            return Response({'detail': 'This payout has already been released.'}, status=400)
        payment.payout_status = 'released'
        payment.released_by = request.user
        payment.released_at = timezone.now()
        payment.save(update_fields=['payout_status', 'released_by', 'released_at'])
        return Response(PayoutSerializer(payment).data)
