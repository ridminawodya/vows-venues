from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, generics
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import Payment
from .serializers import PaymentSerializer, PaymentInitiateSerializer, PaymentConfirmSerializer
from proposals.models import Proposal


class PaymentListView(generics.ListAPIView):
    """GET /api/payments/?proposal_id=5"""
    serializer_class = PaymentSerializer

    def get_queryset(self):
        qs = Payment.objects.all()
        proposal_id = self.request.query_params.get("proposal_id")
        if proposal_id:
            qs = qs.filter(proposal_id=proposal_id)
        return qs.order_by("-created_at")


class PaymentInitiateView(APIView):
    """
    POST /api/payments/initiate/
    Couple submits payment details.
    In production: call payment gateway here and return redirect URL.
    For now: create a pending Payment, return it.
    """
    def post(self, request):
        ser = PaymentInitiateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        proposal = get_object_or_404(Proposal, pk=ser.validated_data["proposal_id"])

        # Guard: advance payment only allowed when pencil_booked
        if ser.validated_data["payment_type"] == Payment.TYPE_ADVANCE:
            if proposal.status != Proposal.STATUS_PENCIL_BOOKED:
                return Response({"error": "Proposal must be pencil booked before advance payment."}, status=400)
            if proposal.is_expired:
                return Response({"error": "Pencil booking has expired."}, status=400)
            amount = proposal.advance_amount

        elif ser.validated_data["payment_type"] == Payment.TYPE_BALANCE:
            if proposal.status != Proposal.STATUS_CONFIRMED:
                return Response({"error": "Proposal must be confirmed for final payment."}, status=400)
            amount = proposal.balance_amount
        else:
            return Response({"error": "Invalid payment type."}, status=400)

        payment = Payment.objects.create(
            proposal     = proposal,
            payment_type = ser.validated_data["payment_type"],
            method       = ser.validated_data["method"],
            amount       = amount,
            status       = Payment.STATUS_PENDING,
            reference    = ser.validated_data["reference"],
            notes        = ser.validated_data.get("notes", ""),
        )
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


class PaymentConfirmView(APIView):
    """
    POST /api/payments/<pk>/confirm/
    Simulates gateway callback — marks payment success and
    upgrades proposal from pencil_booked → confirmed.
    """
    def post(self, request, pk):
        payment = get_object_or_404(Payment, pk=pk)
        ser = PaymentConfirmSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        if payment.status != Payment.STATUS_PENDING:
            return Response({"error": "Payment is not in pending state."}, status=400)

        payment.status      = Payment.STATUS_SUCCESS
        payment.gateway_ref = ser.validated_data["gateway_ref"]
        payment.paid_at     = timezone.now()
        payment.save()

        # Upgrade proposal status
        proposal = payment.proposal
        if payment.payment_type == Payment.TYPE_ADVANCE:
            proposal.status = Proposal.STATUS_CONFIRMED
            proposal.save()

        return Response(PaymentSerializer(payment).data)


class PaymentDetailView(generics.RetrieveAPIView):
    """GET /api/payments/<pk>/"""
    queryset         = Payment.objects.all()
    serializer_class = PaymentSerializer
