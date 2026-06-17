import random
from datetime import timedelta

from django.contrib.auth import authenticate
from django.core.mail import send_mail
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User, OTPToken, KYCDocument
from .serializers import RegisterSerializer, KYCDocumentSerializer, KYCQueueSerializer


def send_otp_email(user):
    """Generate a 6-digit OTP, save it, and email it to the user."""
    token = str(random.randint(100000, 999999))
    OTPToken.objects.create(
        user=user,
        token=token,
        expires_at=timezone.now() + timedelta(minutes=5),
    )
    send_mail(
        subject='Your Vows & Venues verification code',
        message=f'Your OTP code is: {token}\n\nThis code expires in 5 minutes.',
        from_email=None,  # uses DEFAULT_FROM_EMAIL
        recipient_list=[user.email],
        fail_silently=False,
    )


# ── 1. REGISTER ──
@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        send_otp_email(user)
        return Response(
            {'message': 'Account created. Check your email for the OTP code.', 'email': user.email},
            status=status.HTTP_201_CREATED
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ── 2. VERIFY OTP ──
@api_view(['POST'])
@permission_classes([AllowAny])
def verify_otp(request):
    email = request.data.get('email')
    code  = request.data.get('otp')

    if not email or not code:
        return Response({'error': 'Email and OTP are required'}, status=400)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    otp = OTPToken.objects.filter(user=user, token=code, used=False).order_by('-created_at').first()

    if not otp:
        return Response({'error': 'Invalid OTP code'}, status=400)

    if otp.expires_at < timezone.now():
        return Response({'error': 'OTP has expired. Please request a new one.'}, status=400)

    otp.used = True
    otp.save()

    user.is_verified = True
    user.save()

    refresh = RefreshToken.for_user(user)
    return Response({
        'access':  str(refresh.access_token),
        'refresh': str(refresh),
        'role':    user.role,
        'name':    user.first_name,
    })


# ── RESEND OTP ──
@api_view(['POST'])
@permission_classes([AllowAny])
def resend_otp(request):
    email = request.data.get('email')
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    send_otp_email(user)
    return Response({'message': 'A new OTP has been sent to your email.'})


# ── 3. LOGIN ──
@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    email    = request.data.get('email')
    password = request.data.get('password')

    user = authenticate(request, username=email, password=password)

    if user is None:
        return Response({'error': 'Invalid email or password'}, status=401)

    if not user.is_verified:
        return Response({'error': 'Please verify your email first'}, status=403)

    refresh = RefreshToken.for_user(user)
    return Response({
        'access':  str(refresh.access_token),
        'refresh': str(refresh),
        'role':    user.role,
        'name':    user.first_name,
        'email':   user.email,
    })


# ── 4. FORGOT PASSWORD ──
@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password(request):
    email = request.data.get('email')
    try:
        user = User.objects.get(email=email)
        send_otp_email(user)
    except User.DoesNotExist:
        pass  # Don't reveal whether the email exists

    return Response({'message': 'If this email is registered, a reset code has been sent.'})


# ── RESET PASSWORD (after OTP verified) ──
@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password(request):
    email        = request.data.get('email')
    code         = request.data.get('otp')
    new_password = request.data.get('password')

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    otp = OTPToken.objects.filter(user=user, token=code, used=False).order_by('-created_at').first()
    if not otp or otp.expires_at < timezone.now():
        return Response({'error': 'Invalid or expired code'}, status=400)

    otp.used = True
    otp.save()

    user.set_password(new_password)
    user.save()

    return Response({'message': 'Password reset successful. You can now log in.'})


# ── 5. KYC UPLOAD ──
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def kyc_upload(request):
    doc_type = request.data.get('doc_type')
    doc_url  = request.data.get('doc_url')
    side     = request.data.get('side', 'front')

    if not doc_type or not doc_url:
        return Response({'error': 'doc_type and doc_url are required'}, status=400)

    doc = KYCDocument.objects.create(
        user=request.user,
        doc_type=doc_type,
        doc_url=doc_url,
        side=side,
        status='pending',
    )
    return Response(KYCDocumentSerializer(doc).data, status=201)


# ── 6. KYC QUEUE (Sub Admin view) ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def kyc_queue(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    status_filter = request.query_params.get('status')
    docs = KYCDocument.objects.select_related('user').order_by('-submitted_at')

    if status_filter and status_filter != 'all':
        docs = docs.filter(status=status_filter)

    return Response(KYCQueueSerializer(docs, many=True).data)


# ── 7. KYC REVIEW (approve/reject) ──
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def kyc_review(request, pk):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    try:
        doc = KYCDocument.objects.get(pk=pk)
    except KYCDocument.DoesNotExist:
        return Response({'error': 'Document not found'}, status=404)

    new_status = request.data.get('status')
    if new_status not in ('approved', 'rejected'):
        return Response({'error': 'status must be "approved" or "rejected"'}, status=400)

    doc.status      = new_status
    doc.reviewed_by = request.user
    doc.reviewed_at = timezone.now()
    doc.save()

    # If all docs for this user are approved, mark user as KYC-verified
    if new_status == 'approved':
        pending = KYCDocument.objects.filter(user=doc.user, status='pending').exists()
        if not pending:
            doc.user.is_verified = True
            doc.user.save()

    return Response(KYCQueueSerializer(doc).data)


# ── CURRENT USER PROFILE ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    return Response({
        'id': user.id,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'email': user.email,
        'phone': user.phone,
        'role': user.role,
        'is_verified': user.is_verified,
    })