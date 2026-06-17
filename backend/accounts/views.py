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

from .models import User, OTPToken, KYCDocument, Report, FraudFlag, AuditLog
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

# ── SUBMIT REPORT (any logged-in user) ──
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_report(request):
    reported_id = request.data.get('reported_user_id')
    reason      = request.data.get('reason')
    description = request.data.get('description', '')

    if not reported_id or not reason:
        return Response({'error': 'reported_user_id and reason are required'}, status=400)

    try:
        reported_user = User.objects.get(pk=reported_id)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    if reported_user == request.user:
        return Response({'error': 'You cannot report yourself'}, status=400)

    report = Report.objects.create(
        reporter=request.user,
        reported_user=reported_user,
        reason=reason,
        description=description,
    )

    # Auto-flag if user has 3+ open reports
    open_reports = Report.objects.filter(
        reported_user=reported_user,
        status='open'
    ).count()

    if open_reports >= 3:
        FraudFlag.objects.get_or_create(
            user=reported_user,
            flag_type='suspicious_login',
            defaults={
                'detail': f'Auto-flagged: {open_reports} open reports received',
                'risk_level': 'high',
                'auto_actioned': True,
            }
        )

    # Auto-suspend if 5+ open reports
    if open_reports >= 5:
        reported_user.is_active = False
        reported_user.save()
        AuditLog.objects.create(
            actor=None,
            action='AUTO_SUSPEND',
            target_id=reported_user.id,
            old_value='active',
            new_value='suspended',
            ip_address=request.META.get('REMOTE_ADDR'),
        )

    return Response({'message': 'Report submitted successfully', 'id': report.id}, status=201)


# ── GET ALL REPORTS (Sub Admin) ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_reports(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    status_filter = request.query_params.get('status', 'open')
    reports = Report.objects.select_related(
        'reporter', 'reported_user', 'reviewed_by'
    ).order_by('-created_at')

    if status_filter != 'all':
        reports = reports.filter(status=status_filter)

    data = [{
        'id':            r.id,
        'reporter':      f'{r.reporter.first_name} {r.reporter.last_name}',
        'reporter_email': r.reporter.email,
        'reported':      f'{r.reported_user.first_name} {r.reported_user.last_name}',
        'reported_email': r.reported_user.email,
        'reported_id':   r.reported_user.id,
        'reason':        r.reason,
        'description':   r.description,
        'status':        r.status,
        'created_at':    r.created_at.isoformat(),
    } for r in reports]

    return Response(data)


# ── ACTION A REPORT (Sub Admin) ──
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def action_report(request, pk):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    try:
        report = Report.objects.get(pk=pk)
    except Report.DoesNotExist:
        return Response({'error': 'Report not found'}, status=404)

    new_status = request.data.get('status')
    if new_status not in ('actioned', 'dismissed'):
        return Response({'error': 'status must be actioned or dismissed'}, status=400)

    report.status      = new_status
    report.reviewed_by = request.user
    report.save()

    # Log the action
    AuditLog.objects.create(
        actor=request.user,
        action=f'REPORT_{new_status.upper()}',
        target_id=report.reported_user.id,
        old_value='open',
        new_value=new_status,
        ip_address=request.META.get('REMOTE_ADDR'),
    )

    return Response({'message': f'Report {new_status} successfully'})


# ── GET FRAUD FLAGS (Sub Admin) ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_fraud_flags(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    flags = FraudFlag.objects.select_related('user').order_by('-created_at')

    data = [{
        'id':           f.id,
        'user':         f'{f.user.first_name} {f.user.last_name}',
        'email':        f.user.email,
        'user_id':      f.user.id,
        'flag_type':    f.flag_type,
        'detail':       f.detail,
        'risk_level':   f.risk_level,
        'auto_actioned': f.auto_actioned,
        'created_at':   f.created_at.isoformat(),
    } for f in flags]

    return Response(data)


# ── BAN USER (Sub Admin) ──
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def ban_user(request, pk):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    user.is_active = False
    user.save()

    AuditLog.objects.create(
        actor=request.user,
        action='BAN_USER',
        target_id=user.id,
        old_value='active',
        new_value='banned',
        ip_address=request.META.get('REMOTE_ADDR'),
    )

    return Response({'message': f'{user.email} has been banned'})


# ── GET AUDIT LOG (Admin only) ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_audit_log(request):
    if request.user.role != 'admin':
        return Response({'error': 'Admin only'}, status=403)

    logs = AuditLog.objects.select_related('actor').order_by('-timestamp')[:200]

    data = [{
        'id':         l.id,
        'actor':      f'{l.actor.first_name} {l.actor.last_name}' if l.actor else 'System',
        'action':     l.action,
        'target_id':  l.target_id,
        'old_value':  l.old_value,
        'new_value':  l.new_value,
        'ip_address': l.ip_address,
        'timestamp':  l.timestamp.isoformat(),
    } for l in logs]

    return Response(data)

# ── GET ALL USERS (Sub Admin / Admin) ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def all_users(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    role_filter = request.query_params.get('role')
    users = User.objects.all().order_by('-date_joined')

    if role_filter and role_filter != 'all':
        users = users.filter(role=role_filter)

    data = [{
        'id':           u.id,
        'first_name':   u.first_name,
        'last_name':    u.last_name,
        'email':        u.email,
        'phone':        u.phone,
        'role':         u.role,
        'is_active':    u.is_active,
        'is_verified':  u.is_verified,
        'date_joined':  u.date_joined.isoformat(),
    } for u in users]

    return Response(data)


# ── USER ACTION (suspend/reactivate, Sub Admin) ──
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def user_action(request, pk):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    action = request.data.get('action')
    if action not in ('suspend', 'reactivate'):
        return Response({'error': 'action must be "suspend" or "reactivate"'}, status=400)

    old_status = 'active' if user.is_active else 'suspended'
    user.is_active = (action == 'reactivate')
    user.save()

    AuditLog.objects.create(
        actor=request.user,
        action=f'USER_{action.upper()}',
        target_id=user.id,
        old_value=old_status,
        new_value='active' if user.is_active else 'suspended',
        ip_address=request.META.get('REMOTE_ADDR'),
    )

    return Response({'message': f'{user.email} has been {action}d'})


# ── SUB ADMIN DASHBOARD STATS ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def subadmin_stats(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    data = {
        'total_users':       User.objects.count(),
        'pending_kyc':       KYCDocument.objects.filter(status='pending').count(),
        'open_reports':      Report.objects.filter(status='open').count(),
        'high_risk_flags':   FraudFlag.objects.filter(risk_level='high').count(),
        'suspended_users':   User.objects.filter(is_active=False).count(),
    }

    return Response(data)