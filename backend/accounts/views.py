import os
import random
import datetime
from datetime import timedelta
from django.contrib.auth import authenticate
from django.core.mail import send_mail
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db.models import Q
from wedding.serializers import CoupleProfileSerializer
from django.views.decorators.cache import never_cache
from django_ratelimit.decorators import ratelimit
from rest_framework import status
from wedding.models import CoupleProfile
from rest_framework.decorators import api_view, permission_classes, authentication_classes, parser_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from .models import User, OTPToken, KYCDocument, Report, FraudFlag, AuditLog
from .serializers import RegisterSerializer, KYCDocumentSerializer, KYCQueueSerializer
from matchmaking.models import PersonalInfo
from profiles.promotion import promote_personal_info_to_profile
from matchmaking.models import TrialInterest
from profiles.models import MatchInterest, UserAction
from payments.models import Payment
from wedding_services.models import Testimonial
from wedding_services.serializers import TestimonialQueueSerializer

GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID')


def issue_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'role': user.role,
        'name': user.first_name,
        'email': user.email,
        'profile_complete': user.profile_complete,
    }


def rate_limited_response():
    return Response(
        {'error': 'Too many requests. Please try again later.'},
        status=429
    )


def link_pending_couple_invite(user):
    """If someone invited this exact email before `user` had an account
    (see wedding.views.InviteCoupleView), attach the new account to that
    pending invite now so it shows up under "My Partner" immediately."""
    invite = CoupleProfile.objects.filter(
        partner_user__isnull=True, partner_email__iexact=user.email, status='pending'
    ).first()
    if invite:
        invite.partner_user = user
        invite.partner_email = ''
        invite.save(update_fields=['partner_user', 'partner_email'])


# ── 1. REGISTER ──
# Max 3 registrations per hour per IP
@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    from django_ratelimit.core import is_ratelimited
    limited = is_ratelimited(
        request, group='register', key='ip',
        rate='3/h', method='POST', increment=True
    )
    if limited:
        return rate_limited_response()

    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        link_pending_couple_invite(user)
        return Response(issue_tokens(user), status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ── 2. GOOGLE AUTH ──
# Max 10 attempts per minute per IP
@api_view(['POST'])
@permission_classes([AllowAny])
def google_auth(request):
    from django_ratelimit.core import is_ratelimited
    limited = is_ratelimited(
        request, group='google_auth', key='ip',
        rate='10/m', method='POST', increment=True
    )
    if limited:
        return rate_limited_response()

    userinfo = request.data.get('userinfo')
    if not userinfo:
        return Response({'error': 'Missing user info'}, status=400)

    email = userinfo.get('email')
    if not email or not userinfo.get('email_verified'):
        return Response({'error': 'Google account email not verified'}, status=400)

    google_sub = userinfo.get('sub')
    first_name = userinfo.get('given_name', '')
    last_name = userinfo.get('family_name', '')

    user = User.objects.filter(google_sub=google_sub).first()
    if not user:
        user = User.objects.filter(email=email).first()
        if user:
            user.google_sub = google_sub
            user.save()
        else:
            user = User.objects.create(
                email=email,
                first_name=first_name,
                last_name=last_name,
                google_sub=google_sub,
                auth_provider='google',
                is_verified=True,
            )
            user.set_unusable_password()
            user.save()
            link_pending_couple_invite(user)

    user.check_suspension_expired()
    if not user.is_active:
        return Response({'error': 'This account has been suspended'}, status=403)

    return Response(issue_tokens(user))


# ── 3. COMPLETE PROFILE ──
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def complete_profile(request):
    user = request.user
    role = request.data.get('role')
    phone = request.data.get('phone')
    if role:
        user.role = role
    if phone:
        user.phone = phone
    user.save()
    return Response({
        'message': 'Profile updated',
        'role': user.role,
        'profile_complete': user.profile_complete,
    })

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def set_service_mode(request):
    mode = request.data.get('service_mode')
    if mode not in ('matchmaking', 'wedding_only'):
        return Response({'error': "service_mode must be 'matchmaking' or 'wedding_only'"}, status=400)
    request.user.service_mode = mode
    request.user.save(update_fields=['service_mode'])
    return Response({'service_mode': request.user.service_mode})


# ── 4. LOGIN ──
# Max 5 attempts per 15 minutes per IP
@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([])
def login(request):
    email = request.data.get('email')
    password = request.data.get('password')

    # Check if user registered via Google and has no usable password
    existing_user = User.objects.filter(email__iexact=email).first()
    if existing_user and existing_user.auth_provider == 'google' and not existing_user.has_usable_password():
        return Response(
            {'error': 'This account uses Google sign-in. Please use the "Continue with Google" button.'},
            status=401
        )

    user = authenticate(request, username=email, password=password)

    if user is None:
        return Response({'error': 'Invalid email or password'}, status=401)

    user.check_suspension_expired()
    if not user.is_active:
        return Response({'error': 'This account has been suspended'}, status=403)

    return Response(issue_tokens(user))


# ── 5. FORGOT PASSWORD ──
# Max 3 requests per hour per IP
@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password(request):
    from django_ratelimit.core import is_ratelimited
    limited = is_ratelimited(
        request, group='forgot_password', key='ip',
        rate='3/h', method='POST', increment=True
    )
    if limited:
        return Response(
            {'error': 'Too many reset attempts. Please try again in an hour.'},
            status=429
        )

    email = request.data.get('email')
    print(f"DEBUG: forgot_password called for email={email!r}")
    try:
        user = User.objects.get(email=email)
        print(f"DEBUG: user found: {user.email}")
        token = str(random.randint(100000, 999999))
        OTPToken.objects.create(
            user=user,
            token=token,
            expires_at=timezone.now() + timedelta(minutes=5),
        )
        print(f"DEBUG: OTP created: {token}, attempting send_mail...")
        send_mail(
            subject='Your Vows & Venues password reset code',
            message=f'Your reset code is: {token}\n\nThis code expires in 5 minutes.',
            from_email=None,
            recipient_list=[user.email],
            fail_silently=False,
        )
        print("DEBUG: send_mail returned successfully")
    except User.DoesNotExist:
        print(f"DEBUG: User.DoesNotExist for email={email!r}")
    except Exception as e:
        print(f"DEBUG: send_mail FAILED with exception: {e!r}")

    return Response({'message': 'If this email is registered, a reset code has been sent.'})

# ── 6. RESET PASSWORD ──
@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password(request):
    email = request.data.get('email')
    code = request.data.get('otp')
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


# ── 7. KYC UPLOAD ──
# Max 5 uploads per hour per user
KYC_ALLOWED_CONTENT_TYPES = ('image/jpeg', 'image/jpg', 'image/png', 'application/pdf')
KYC_MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def kyc_upload(request):
    from django_ratelimit.core import is_ratelimited
    limited = is_ratelimited(
        request, group='kyc_upload', key='user',
        rate='5/h', method='POST', increment=True
    )
    if limited:
        return Response(
            {'error': 'Too many upload attempts. Please try again later.'},
            status=429
        )

    doc_type      = request.data.get('doc_type')
    document      = request.FILES.get('document')
    side          = request.data.get('side', 'front')
    date_of_birth = request.data.get('date_of_birth')

    if not doc_type or not document:
        return Response({'error': 'doc_type and document are required'}, status=400)

    if document.content_type not in KYC_ALLOWED_CONTENT_TYPES:
        return Response({'error': 'Only JPG, PNG or PDF files are allowed'}, status=400)
    if document.size > KYC_MAX_FILE_SIZE:
        return Response({'error': 'File size must be under 5MB'}, status=400)

    if date_of_birth:
        try:
            dob = datetime.date.fromisoformat(date_of_birth)
            request.user.date_of_birth = dob
            request.user.save()
        except ValueError:
            return Response({'error': 'Invalid date format. Use YYYY-MM-DD.'}, status=400)

    doc = KYCDocument.objects.create(
        user=request.user,
        doc_type=doc_type,
        document=document,
        side=side,
        status='pending',
    )
    return Response(KYCDocumentSerializer(doc).data, status=201)


# ── 7b. KYC STATUS (gates access for the account itself) ──
# Drives the "your account is under review" gate shown by the frontend on
# every protected dashboard entry point (seeker/matchmaking DashboardShell,
# vendor-dashboard layout) until a subadmin has approved the account's KYC.
#
# Deliberately derived only from KYCDocument rows, NOT User.is_verified —
# that field defaults to True for every account (see accounts/models.py)
# and is also used to mean "email verified" (set True on Google sign-in
# regardless of KYC), so it can't be trusted to mean "KYC approved" here.
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def kyc_status(request):
    docs = KYCDocument.objects.filter(user=request.user)
    if not docs.exists():
        return Response({'kyc_status': 'not_submitted'})
    if docs.filter(status='pending').exists():
        return Response({'kyc_status': 'pending'})
    if docs.filter(status='rejected').exists():
        return Response({'kyc_status': 'rejected'})
    return Response({'kyc_status': 'approved'})


# ── 8. KYC QUEUE (Sub Admin view) ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def kyc_queue(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    status_filter = request.query_params.get('status')
    docs = KYCDocument.objects.select_related('user').order_by('-submitted_at')

    if status_filter and status_filter != 'all':
        docs = docs.filter(status=status_filter)

    return Response(KYCQueueSerializer(docs, many=True, context={'request': request}).data)


# ── 9. KYC REVIEW (approve/reject) ──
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
    reason     = request.data.get('reason', '')

    if new_status not in ('approved', 'rejected'):
        return Response({'error': 'status must be "approved" or "rejected"'}, status=400)

    doc.status      = new_status
    doc.reviewed_by = request.user
    doc.reviewed_at = timezone.now()
    doc.save()

    if new_status == 'approved':
        pending = KYCDocument.objects.filter(user=doc.user, status='pending').exists()
        if not pending:
            doc.user.is_verified = True
            doc.user.save()
            if hasattr(doc.user, 'profile'):
                doc.user.profile.is_verified = True
                doc.user.profile.save(update_fields=['is_verified'])

    if new_status == 'rejected' and reason == 'underage':
        user_email = doc.user.email
        user_id    = doc.user.id
        doc.user.delete()
        AuditLog.objects.create(
            actor=request.user,
            action='AUTO_DELETE_UNDERAGE',
            target_id=user_id,
            old_value=user_email,
            new_value='deleted',
            ip_address=request.META.get('REMOTE_ADDR'),
        )
        return Response({'message': f'Account for {user_email} permanently deleted — underage user.'})

    return Response(KYCQueueSerializer(doc).data)


# ── TESTIMONIAL QUEUE (Sub Admin) ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def testimonial_queue(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    status_filter = request.query_params.get('status')
    testimonials = Testimonial.objects.select_related('couple__couple_profile', 'submitted_by').order_by('-created_at')

    if status_filter and status_filter != 'all':
        testimonials = testimonials.filter(status=status_filter)

    return Response(TestimonialQueueSerializer(testimonials, many=True, context={"request": request}).data)


# ── TESTIMONIAL REVIEW (approve/reject) ──
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def testimonial_review(request, pk):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    try:
        testimonial = Testimonial.objects.get(pk=pk)
    except Testimonial.DoesNotExist:
        return Response({'error': 'Testimonial not found'}, status=404)

    new_status = request.data.get('status')
    if new_status not in ('approved', 'rejected'):
        return Response({'error': 'status must be "approved" or "rejected"'}, status=400)

    testimonial.status = new_status
    testimonial.reviewed_by = request.user
    testimonial.save(update_fields=['status', 'reviewed_by'])

    return Response(TestimonialQueueSerializer(testimonial, context={"request": request}).data)


# ── CURRENT USER PROFILE ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    return Response({
        'id':               user.id,
        'first_name':       user.first_name,
        'last_name':        user.last_name,
        'email':            user.email,
        'phone':            user.phone,
        'role':             user.role,
        'is_verified':      user.is_verified,
        'profile_complete': user.profile_complete,
        'service_mode': user.service_mode,
    })


# ── SUPPORT AGENT ──
# Returns the subadmin/admin that users and vendors should message for
# platform support — there's no per-user assignment, so this is just the
# earliest-created staff account. Used by the frontend to start (or find)
# a messaging.Conversation with support without hardcoding an id client-side.
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def support_agent(request):
    agent = User.objects.filter(role__in=['subadmin', 'admin']).order_by('date_joined').first()
    if not agent:
        return Response({'error': 'No support agent available'}, status=404)
    return Response({
        'id':         agent.id,
        'first_name': agent.first_name,
        'last_name':  agent.last_name,
    })

@api_view(['GET'])
@permission_classes([AllowAny])
def couple_profile(request, couple_id):
    try:
        cp = CoupleProfile.objects.select_related('user').get(couple_id=couple_id)
    except CoupleProfile.DoesNotExist:
        return Response({'error': 'Couple profile not found'}, status=404)
    return Response(CoupleProfileSerializer(cp).data)


# ── SUBMIT REPORT ──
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

    open_reports = Report.objects.filter(reported_user=reported_user, status='open').count()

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
    reports = Report.objects.select_related('reporter', 'reported_user', 'reviewed_by').order_by('-created_at')

    if status_filter != 'all':
        reports = reports.filter(status=status_filter)

    data = [{
        'id':             r.id,
        'reporter':       f'{r.reporter.first_name} {r.reporter.last_name}',
        'reporter_email': r.reporter.email,
        'reporter_id':    r.reporter.id,
        'reported':       f'{r.reported_user.first_name} {r.reported_user.last_name}',
        'reported_email': r.reported_user.email,
        'reported_id':    r.reported_user.id,
        'reported_role':  r.reported_user.role,
        'reason':         r.reason,
        'description':    r.description,
        'status':         r.status,
        'created_at':     r.created_at.isoformat(),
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
        'id':            f.id,
        'user':          f'{f.user.first_name} {f.user.last_name}',
        'email':         f.user.email,
        'user_id':       f.user.id,
        'flag_type':     f.flag_type,
        'flagType':      f.flag_type,
        'detail':        f.detail,
        'risk_level':    f.risk_level,
        'riskLevel':     f.risk_level,
        'auto_actioned': f.auto_actioned,
        'autoActioned':  f.auto_actioned,
        'created_at':    f.created_at.isoformat(),
        'createdAt':     f.created_at.isoformat(),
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
    users = User.objects.all().order_by('-date_joined').select_related('profile', 'profile__education_level')

    if role_filter and role_filter != 'all':
        users = users.filter(role=role_filter)

    data = [{
        'id':          u.id,
        'first_name':  u.first_name,
        'last_name':   u.last_name,
        'email':       u.email,
        'phone':       u.phone,
        'role':        u.role,
        'is_active':   u.is_active,
        'is_verified': u.is_verified,
        'date_joined': u.date_joined.isoformat(),
        'suspended_until': u.suspended_until.isoformat() if u.suspended_until else None,
    } for u in users]

    return Response(data)


# ── GET SINGLE USER DETAIL (Sub Admin / Admin) ──
# Feeds the "view" modal on the All Users table with everything the list
# endpoint above deliberately omits to stay light: matchmaking profile
# fields, latest KYC submission, and an activity/relationship summary.
# Kept as a separate on-demand endpoint rather than folded into all_users
# so the list view (which can be dozens/hundreds of rows) doesn't pay for
# joins and aggregates that only the single row someone clicks "view" on
# actually needs.
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_detail(request, pk):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    try:
        user = User.objects.select_related('profile', 'profile__education_level').get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    profile_data = None
    profile = getattr(user, 'profile', None)
    if profile:
        profile_data = {
            'full_name':            profile.full_name,
            'gender':                profile.gender,
            'date_of_birth':         profile.date_of_birth.isoformat() if profile.date_of_birth else None,
            'age':                   profile.age,
            'religion':              profile.religion,
            'caste':                 profile.caste,
            'district':              profile.district,
            'province':              profile.province,
            'family_background':     profile.family_background,
            'height_cm':             profile.height_cm,
            'education_level':       profile.education_level.label if profile.education_level else None,
            'profession_category':   profile.profession_category,
            'profession_title':      profile.profession_title,
            'civil_status':          profile.civil_status,
            'lifestyle_tags':        profile.lifestyle_tags,
            'bio':                   profile.bio,
            'profile_completion_pct': profile.profile_completion_pct,
            'is_verified':           profile.is_verified,
        }

    latest_kyc = KYCDocument.objects.filter(user=user).order_by('-submitted_at').first()
    kyc_data = None
    if latest_kyc:
        kyc_data = {
            'status':        latest_kyc.status,
            'doc_type':      latest_kyc.doc_type,
            'submitted_at':  latest_kyc.submitted_at.isoformat(),
            'reviewed_at':   latest_kyc.reviewed_at.isoformat() if latest_kyc.reviewed_at else None,
            'document_count': KYCDocument.objects.filter(user=user).count(),
        }

    activity = {
        'reports_received': Report.objects.filter(reported_user=user).count(),
        'reports_made':     Report.objects.filter(reporter=user).count(),
    }
    if profile:
        activity['interests_sent'] = MatchInterest.objects.filter(initiator=profile).count()
        activity['interests_received'] = MatchInterest.objects.filter(target=profile).count()
        activity['mutual_matches'] = MatchInterest.objects.filter(
            initiator=profile, status='accepted'
        ).count() + MatchInterest.objects.filter(target=profile, status='accepted').count()
    couple = CoupleProfile.objects.filter(
        Q(user=user) | Q(partner_user=user)
    ).order_by('-created_at').first()
    if couple:
        activity['couple_status'] = couple.status
        activity['couple_id'] = couple.couple_id

    return Response({
        'id':          user.id,
        'first_name':  user.first_name,
        'last_name':   user.last_name,
        'email':       user.email,
        'phone':       user.phone,
        'role':        user.role,
        'is_active':   user.is_active,
        'is_verified': user.is_verified,
        'date_joined': user.date_joined.isoformat(),
        'suspended_until': user.suspended_until.isoformat() if user.suspended_until else None,
        'profile':  profile_data,
        'kyc':      kyc_data,
        'activity': activity,
    })


# ── USER ACTION (suspend/reactivate) ──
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

    duration_days = None
    if action == 'suspend':
        duration_days = request.data.get('duration_days')
        if duration_days is not None:
            try:
                duration_days = int(duration_days)
            except (TypeError, ValueError):
                return Response({'error': 'duration_days must be a number or null'}, status=400)
            if duration_days <= 0:
                return Response({'error': 'duration_days must be positive'}, status=400)
        user.suspended_until = timezone.now() + timedelta(days=duration_days) if duration_days else None
    else:
        user.suspended_until = None

    user.save()

    new_status = 'active' if user.is_active else (
        f'suspended until {user.suspended_until.isoformat()}' if user.suspended_until else 'suspended (permanent)'
    )
    AuditLog.objects.create(
        actor=request.user,
        action=f'USER_{action.upper()}',
        target_id=user.id,
        old_value=old_status,
        new_value=new_status,
        ip_address=request.META.get('REMOTE_ADDR'),
    )

    return Response({
        'message': f'{user.email} has been {action}d',
        'suspended_until': user.suspended_until.isoformat() if user.suspended_until else None,
    })


# ── SUB ADMIN DASHBOARD STATS ──
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def subadmin_stats(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    data = {
        'total_users':     User.objects.count(),
        'pending_kyc':     KYCDocument.objects.filter(status='pending').count(),
        'open_reports':    Report.objects.filter(status='open').count(),
        'high_risk_flags': FraudFlag.objects.filter(risk_level='high').count(),
        'suspended_users': User.objects.filter(is_active=False).count(),
    }

    return Response(data)


# ── SUB ADMIN SYSTEM OVERVIEW (charts) ──
# Aggregated, pre-bucketed data for the "Overview" dashboard tab — one call
# instead of the frontend pulling full querysets and reducing client-side.
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def subadmin_overview(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    from django.db.models import Count
    from django.db.models.functions import TruncDay
    from proposals.models import Proposal
    from engagements.models import Engagement
    from vendors.models import ServicePackage, Review

    since = timezone.now() - timedelta(days=90)

    def daily_counts(qs, date_field):
        rows = (
            qs.filter(**{f'{date_field}__gte': since})
              .annotate(day=TruncDay(date_field))
              .values('day')
              .annotate(count=Count('id'))
              .order_by('day')
        )
        return [{'date': r['day'].date().isoformat(), 'count': r['count']} for r in rows]

    # ── User growth & roles ──
    # Internal staff accounts (admin/subadmin) are excluded — this chart is
    # about platform user growth, not the team operating it.
    platform_users = User.objects.exclude(role__in=['admin', 'subadmin'])
    signups_by_day = daily_counts(platform_users, 'date_joined')
    users_by_role = list(
        platform_users.values('role').annotate(count=Count('id')).order_by('-count')
    )
    active_count = platform_users.filter(is_active=True).count()
    suspended_count = platform_users.filter(is_active=False).count()

    # ── KYC & trust/safety ──
    kyc_by_day = daily_counts(KYCDocument.objects, 'submitted_at')
    kyc_by_status = list(
        KYCDocument.objects.values('status').annotate(count=Count('id')).order_by('status')
    )
    reports_by_reason = list(
        Report.objects.values('reason').annotate(count=Count('id')).order_by('-count')
    )
    reports_by_status = list(
        Report.objects.values('status').annotate(count=Count('id')).order_by('status')
    )
    flags_by_risk = list(
        FraudFlag.objects.values('risk_level').annotate(count=Count('id')).order_by('-count')
    )

    # ── Matchmaking activity ──
    interests_by_day = daily_counts(MatchInterest.objects, 'created_at')
    interests_by_status = list(
        MatchInterest.objects.values('status').annotate(count=Count('id')).order_by('-count')
    )
    actions_by_type = list(
        UserAction.objects.values('action').annotate(count=Count('id')).order_by('-count')
    )

    # ── Wedding pipeline funnel ──
    proposals_by_status = list(
        Proposal.objects.values('status').annotate(count=Count('id')).order_by('-count')
    )
    engagements_by_status = list(
        Engagement.objects.values('status').annotate(count=Count('id')).order_by('-count')
    )
    couples_by_status = list(
        CoupleProfile.objects.values('status').annotate(count=Count('id')).order_by('-count')
    )

    # ── Vendor activity ──
    packages_by_status = list(
        ServicePackage.objects.values('status').annotate(count=Count('id')).order_by('-count')
    )
    packages_by_day = daily_counts(ServicePackage.objects, 'created_at')
    reviews_by_rating = list(
        Review.objects.values('rating').annotate(count=Count('id')).order_by('rating')
    )
    vendor_signups_by_day = daily_counts(User.objects.filter(role='agent'), 'date_joined')

    return Response({
        'users': {
            'signups_by_day': signups_by_day,
            'by_role': users_by_role,
            'active_count': active_count,
            'suspended_count': suspended_count,
        },
        'trust_safety': {
            'kyc_by_day': kyc_by_day,
            'kyc_by_status': kyc_by_status,
            'reports_by_reason': reports_by_reason,
            'reports_by_status': reports_by_status,
            'flags_by_risk': flags_by_risk,
        },
        'matchmaking': {
            'interests_by_day': interests_by_day,
            'interests_by_status': interests_by_status,
            'actions_by_type': actions_by_type,
        },
        'wedding_pipeline': {
            'proposals_by_status': proposals_by_status,
            'engagements_by_status': engagements_by_status,
            'couples_by_status': couples_by_status,
        },
        'vendors': {
            'packages_by_status': packages_by_status,
            'packages_by_day': packages_by_day,
            'reviews_by_rating': reviews_by_rating,
            'vendor_signups_by_day': vendor_signups_by_day,
        },
    })


# ── DATA HEALTH ──
# Read-only reconciliation checks — each one flags a discrepancy that's
# easy to introduce silently (mismatched derived counts, stale rows a
# workflow forgot to clean up) and easy to miss without deliberately
# looking, the same way the confirmed-couples-showing-as-0 bug shipped
# unnoticed until someone happened to compare two screens by hand.
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def subadmin_data_health(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    from wedding.models import CoupleProfile

    checks = []

    # 1) Confirmed couples vs. what Match Review's queue would show as
    # confirmed — these are computed independently (this is a straight
    # CoupleProfile count; Match Review joins through MatchInterest/Payment
    # too), so a mismatch here means Match Review is hiding or
    # mislabeling some confirmed couples again.
    confirmed_couples_count = CoupleProfile.objects.filter(
        status='confirmed', partner_user__isnull=False
    ).count()
    checks.append({
        'key': 'confirmed_couples_reconciliation',
        'label': 'Confirmed couples reconciliation',
        'ok': True,  # nothing external to compare against here beyond the count itself
        'detail': f'{confirmed_couples_count} confirmed couple(s) in wedding.CoupleProfile — cross-check this against Match Review\'s "Already Matched" count.',
        'count': confirmed_couples_count,
    })

    # 2) Stale exclusive pairings — paid photo-unlock, still 'pending',
    # never became a couple or got withdrawn, sitting for a week+. Each one
    # permanently blocks BOTH people in it from appearing as a new match to
    # anyone else (see _exclusively_paired_profile_ids), so this silently
    # shrinks the matching pool the longer it's left alone.
    stale_cutoff = timezone.now() - timedelta(days=7)
    stale_pairings = list(
        MatchInterest.objects.filter(
            status='pending', photo_unlocked=True, created_at__lt=stale_cutoff,
        ).select_related('initiator__user', 'target__user').order_by('created_at')
    )
    checks.append({
        'key': 'stale_exclusive_pairings',
        'label': 'Stale exclusive pairings (7+ days, no resolution)',
        'ok': len(stale_pairings) == 0,
        'detail': f'{len(stale_pairings)} pairing(s) have been exclusively locked for over a week with no couple confirmation or withdrawal.',
        'count': len(stale_pairings),
        'items': [{
            'id': i.id,
            'initiator': f'{i.initiator.user.first_name} {i.initiator.user.last_name}',
            'target': f'{i.target.user.first_name} {i.target.user.last_name}',
            'since': i.created_at.isoformat(),
        } for i in stale_pairings[:20]],
    })

    # 3) Open reports against users who are already suspended/banned — the
    # report itself never auto-resolves once the underlying account action
    # already happened, so these just sit as noise in Reported Users.
    open_reports_on_suspended = list(
        Report.objects.filter(
            status='open', reported_user__is_active=False,
        ).select_related('reported_user').order_by('-created_at')
    )
    checks.append({
        'key': 'open_reports_on_suspended_users',
        'label': 'Open reports against already-suspended users',
        'ok': len(open_reports_on_suspended) == 0,
        'detail': f'{len(open_reports_on_suspended)} open report(s) target a user who is already suspended/banned — likely safe to mark actioned.',
        'count': len(open_reports_on_suspended),
        'items': [{
            'id': r.id,
            'reported': f'{r.reported_user.first_name} {r.reported_user.last_name}',
            'reason': r.reason,
            'created_at': r.created_at.isoformat(),
        } for r in open_reports_on_suspended[:20]],
    })

    # 4) Auto-suspended users (5+ reports, see submit_report) that no
    # subadmin has ever manually reinstated OR banned outright — the
    # auto-suspend is meant as a holding state pending human review, not a
    # final decision, so these are exactly the accounts still waiting on
    # that review.
    auto_suspended_ids = set(
        AuditLog.objects.filter(action='AUTO_SUSPEND').values_list('target_id', flat=True)
    )
    reviewed_ids = set(
        AuditLog.objects.filter(
            action__in=['USER_SUSPEND', 'USER_REACTIVATE', 'BAN_USER'],
            target_id__in=auto_suspended_ids,
        ).values_list('target_id', flat=True)
    )
    unreviewed_ids = auto_suspended_ids - reviewed_ids
    unreviewed_users = list(
        User.objects.filter(id__in=unreviewed_ids, is_active=False)
    )
    checks.append({
        'key': 'unreviewed_auto_suspensions',
        'label': 'Auto-suspended accounts never reviewed',
        'ok': len(unreviewed_users) == 0,
        'detail': f'{len(unreviewed_users)} account(s) were auto-suspended for repeat reports and have never been reinstated or banned by a subadmin.',
        'count': len(unreviewed_users),
        'items': [{
            'id': u.id,
            'name': f'{u.first_name} {u.last_name}',
            'email': u.email,
        } for u in unreviewed_users[:20]],
    })

    return Response({
        'checks': checks,
        'issues_found': sum(1 for c in checks if not c['ok']),
    })


# ── MATCH REVIEW QUEUE ──
# Backed by real payment-gated match data: a MatchInterest's photo unlock
# is paid for via a Payment(purpose='photo_unlock'). Once a subadmin
# approves or rejects that payment (below), its status moves off
# 'completed' and it naturally drops out of this queue.
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def match_review_queue(request):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    from wedding.models import CoupleProfile

    # MatchInterest is only the PAYMENT/photo-unlock record — it is NOT the
    # source of truth for whether two people are actually a couple. Pairs
    # that confirmed via mutual accept (no payment) or a direct partner
    # invite never get a MatchInterest row at all, and a couple's
    # MatchInterest can independently end up 'withdrawn' (e.g. an earlier
    # unrelated cleanup) despite the couple itself still being very much
    # confirmed. So couple state is read from CoupleProfile (authoritative),
    # keyed by (user, partner_user) — MatchInterest/Payment is joined in
    # only to show payment details where one happens to exist, never to
    # decide couple_status.
    interests = MatchInterest.objects.filter(
        photo_unlocked=True,
    ).select_related('initiator__user', 'target__user', 'photo_payment')
    interest_by_pair = {}
    for i in interests:
        interest_by_pair[frozenset((i.initiator.user_id, i.target.user_id))] = i

    couples = CoupleProfile.objects.filter(
        partner_user__isnull=False
    ).select_related('user', 'partner_user').order_by('-created_at')

    data = []
    seen_pairs = set()
    for c in couples:
        pair = frozenset((c.user_id, c.partner_user_id))
        if pair in seen_pairs:
            continue
        seen_pairs.add(pair)

        interest = interest_by_pair.get(pair)
        payment = interest.photo_payment if (interest and interest.photo_payment) else None

        data.append({
            'id': payment.id if payment else f'couple-{c.id}',
            'seeker_name': f'{c.user.first_name} {c.user.last_name}',
            'matched_partner_name': f'{c.partner_user.first_name} {c.partner_user.last_name}',
            'status': payment.status if payment else 'n/a',
            'created_at': (payment.created_at if payment else c.created_at).isoformat(),
            'transaction_reference': (payment.gateway_ref or f'PAY-{payment.id}') if payment else 'No payment (mutual accept / invite)',
            'amount': str(payment.amount_lkr) if payment else '0.00',
            # 'pending'   — in the Couple Room, waiting on the other side to confirm
            # 'confirmed' — fully matched; wedding planning unlocked
            'couple_status': 'confirmed' if c.status == 'confirmed' else 'pending',
        })

    # Also surface photo-unlock payments that never became any kind of
    # couple pairing (or whose pairing was withdrawn) — still worth a
    # subadmin's visibility, just not mixed into confirmed/pending above.
    for i in interests.order_by('-photo_payment__created_at'):
        pair = frozenset((i.initiator.user_id, i.target.user_id))
        if pair in seen_pairs or not i.photo_payment:
            continue
        seen_pairs.add(pair)
        data.append({
            'id': i.photo_payment.id,
            'seeker_name': f'{i.initiator.user.first_name} {i.initiator.user.last_name}',
            'matched_partner_name': f'{i.target.user.first_name} {i.target.user.last_name}',
            'status': i.photo_payment.status,
            'created_at': i.photo_payment.created_at.isoformat(),
            'transaction_reference': i.photo_payment.gateway_ref or f'PAY-{i.photo_payment.id}',
            'amount': str(i.photo_payment.amount_lkr),
            'couple_status': 'withdrawn' if i.status in ('withdrawn', 'declined') else 'none',
        })

    return Response(data)


# ── REVIEW MATCH ACTION ──
# `pk` here is the Payment id (the id the queue above returns). Approve
# marks it verified so it drops off the queue; reject refunds it and
# revokes the photo unlock it had granted.
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def review_match_action(request, pk):
    if request.user.role not in ('subadmin', 'admin'):
        return Response({'error': 'Permission denied'}, status=403)

    action = request.data.get('action')
    if action not in ('approve', 'reject'):
        return Response({'error': 'action must be approve or reject'}, status=400)

    try:
        payment = Payment.objects.get(pk=pk, purpose='photo_unlock')
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found'}, status=404)

    old_status = payment.status
    new_status = 'verified' if action == 'approve' else 'refunded'
    payment.status = new_status
    payment.save(update_fields=['status'])

    if action == 'reject':
        MatchInterest.objects.filter(photo_payment=payment).update(photo_unlocked=False)

    AuditLog.objects.create(
        actor=request.user,
        action=f'MATCH_PAYMENT_{action.upper()}',
        target_id=payment.id,
        old_value=old_status,
        new_value=new_status,
        ip_address=request.META.get('REMOTE_ADDR'),
    )

    return Response({'message': f'Payment {new_status}.'})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def trial_claim_check(request):
    trial = PersonalInfo.objects.filter(
        email__iexact=request.user.email, promoted_profile__isnull=True
    ).first()
    if not trial:
        return Response({'found': False})
    return Response({
        'found': True,
        'trial_id': trial.id,
        'preview': {
            'preferred_name': trial.preferred_name,
            'date_of_birth': trial.date_of_birth,
            'district': trial.district,
            'religion': trial.religion,
            'occupation': trial.occupation,
        },
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def trial_claim_confirm(request):
    trial_id = request.data.get('trial_id')
    if not trial_id:
        return Response({'error': 'trial_id is required'}, status=400)
 
    trial = PersonalInfo.objects.filter(
        pk=trial_id, email__iexact=request.user.email, promoted_profile__isnull=True
    ).first()
    if not trial:
        return Response({'error': 'No matching unclaimed trial record found for your account.'}, status=404)

    profile = promote_personal_info_to_profile(request.user, trial)

    # ── Resolve any TrialInterest rows now that this person is real ──
    resolved = []

    # 1. Interests I sent while still anonymous, toward candidates who
    #    have SINCE registered — create the real MatchInterest now.
    for ti in TrialInterest.objects.filter(viewer=trial).select_related('candidate__promoted_profile'):
        candidate_profile = getattr(ti.candidate, 'promoted_profile', None)
        if candidate_profile:
            MatchInterest.objects.get_or_create(initiator=profile, target=candidate_profile)
            resolved.append(candidate_profile.id)

    # 2. Interests OTHERS sent toward me while I was still anonymous,
    #    where THEY have already registered — create the real
    #    MatchInterest from their side now, retroactively.
    for ti in TrialInterest.objects.filter(candidate=trial).select_related('viewer__promoted_profile'):
        viewer_profile = getattr(ti.viewer, 'promoted_profile', None)
        if viewer_profile:
            MatchInterest.objects.get_or_create(initiator=viewer_profile, target=profile)
            resolved.append(viewer_profile.id)
 
    return Response({
        'message': 'Trial profile linked successfully.',
        'profile_id': profile.id,
        'profile_completion_pct': profile.profile_completion_pct,
        'resolved_match_interests': resolved,
    })