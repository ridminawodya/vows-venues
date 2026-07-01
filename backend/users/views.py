import secrets
from django.contrib.auth import authenticate
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
from rest_framework import status, generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import User, UserProfile, FamilyDetails, ReligiousDetails, LifestyleDetails, PartnerPreferences, UserPhoto, Interaction
from .serializers import (
    RegisterSerializer, LoginSerializer, FullUserSerializer,
    UserProfileSerializer, FamilyDetailsSerializer, ReligiousDetailsSerializer,
    LifestyleDetailsSerializer, PartnerPreferencesSerializer,
    UserPhotoSerializer, PublicProfileSerializer, AdminUserSerializer,
)


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


# ──────────────────────────────────────────────────────────────
# AUTH VIEWS
# ──────────────────────────────────────────────────────────────

class PersonasView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        emails = [
            'priya@vowsandvenues.lk',
            'arjun@vowsandvenues.lk',
            'sanduni@vowsandvenues.lk',
            'roshan@vowsandvenues.lk',
            'dilini@vowsandvenues.lk',
            'jeremy@vowsandvenues.lk',
            'admin@vowsandvenues.lk',
        ]
        # Order user query to match our emails list ordering
        users = User.objects.filter(email__in=emails).select_related(
            'profile', 'family_details', 'religious_details', 'lifestyle_details', 'partner_preferences'
        )
        users_map = {u.email: u for u in users}
        ordered_users = [users_map[email] for email in emails if email in users_map]
        
        data = []
        for user in ordered_users:
            tokens = get_tokens_for_user(user)
            user_data = FullUserSerializer(user).data
            
            # Simple details for the switcher UI
            role = 'Admin' if user.is_staff else f"Seeker ({user.profile.religion if hasattr(user, 'profile') else 'Other'})"
            gender = user.profile.gender if hasattr(user, 'profile') else 'Other'
            display_name = f"{user.profile.first_name} {user.profile.last_name}" if hasattr(user, 'profile') else user.username
            
            data.append({
                'id': str(user.id),
                'email': user.email,
                'username': user.username,
                'role': role,
                'gender': gender,
                'display_name': display_name,
                'user': user_data,
                **tokens
            })
        return Response(data)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            # Send verification email (console backend in dev)
            verify_url = f"{settings.FRONTEND_URL}/verify-email?token={user.email_verification_token}"
            send_mail(
                subject='Verify your Vows & Venues account',
                message=f'Click to verify: {verify_url}',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
            tokens = get_tokens_for_user(user)
            return Response({
                'user': FullUserSerializer(user).data,
                **tokens,
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            request,
            username=serializer.validated_data['email'],
            password=serializer.validated_data['password'],
        )
        if not user:
            return Response({'error': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)
        if user.is_banned:
            return Response({'error': 'Your account has been suspended.'}, status=status.HTTP_403_FORBIDDEN)
        tokens = get_tokens_for_user(user)
        return Response({
            'user': FullUserSerializer(user).data,
            **tokens,
        })


class LogoutView(APIView):
    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            pass
        return Response({'detail': 'Logged out successfully.'})


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get('token') or request.query_params.get('token')
        if not token:
            return Response({'error': 'Token required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user = User.objects.get(email_verification_token=token)
            user.email_verified = True
            user.email_verification_token = ''
            user.save(update_fields=['email_verified', 'email_verification_token'])
            return Response({'detail': 'Email verified successfully.'})
        except User.DoesNotExist:
            return Response({'error': 'Invalid or expired token.'}, status=status.HTTP_400_BAD_REQUEST)


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').lower()
        try:
            user = User.objects.get(email=email)
            token = secrets.token_urlsafe(32)
            user.password_reset_token = token
            user.password_reset_token_expiry = timezone.now() + timedelta(hours=2)
            user.save(update_fields=['password_reset_token', 'password_reset_token_expiry'])
            reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
            send_mail(
                subject='Reset your Vows & Venues password',
                message=f'Click to reset your password (valid 2 hours): {reset_url}',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
        except User.DoesNotExist:
            pass  # Don't reveal whether email exists
        return Response({'detail': 'If that email exists, a reset link has been sent.'})


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get('token')
        new_password = request.data.get('password')
        if not token or not new_password:
            return Response({'error': 'Token and password are required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user = User.objects.get(password_reset_token=token)
            if timezone.now() > user.password_reset_token_expiry:
                return Response({'error': 'Reset token has expired.'}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(new_password)
            user.password_reset_token = ''
            user.save(update_fields=['password', 'password_reset_token'])
            return Response({'detail': 'Password reset successfully.'})
        except User.DoesNotExist:
            return Response({'error': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)


class MeView(APIView):
    def get(self, request):
        return Response(FullUserSerializer(request.user).data)

    def patch(self, request):
        # Top-level user fields
        user = request.user
        if 'username' in request.data:
            user.username = request.data['username']
            user.save(update_fields=['username'])
        return Response(FullUserSerializer(user).data)


# ──────────────────────────────────────────────────────────────
# PROFILE SECTION VIEWS
# ──────────────────────────────────────────────────────────────

class ProfileSectionView(APIView):
    """
    Generic view for updating profile sub-sections.
    Subclasses define model_attr and serializer_class.
    """
    serializer_class = None
    model_attr = None

    def get_object(self):
        return getattr(self.request.user, self.model_attr)

    def get(self, request):
        obj = self.get_object()
        return Response(self.serializer_class(obj).data)

    def patch(self, request):
        obj = self.get_object()
        serializer = self.serializer_class(obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class MyProfileView(ProfileSectionView):
    serializer_class = UserProfileSerializer
    model_attr = 'profile'


class MyFamilyView(ProfileSectionView):
    serializer_class = FamilyDetailsSerializer
    model_attr = 'family_details'


class MyReligionView(ProfileSectionView):
    serializer_class = ReligiousDetailsSerializer
    model_attr = 'religious_details'


class MyLifestyleView(ProfileSectionView):
    serializer_class = LifestyleDetailsSerializer
    model_attr = 'lifestyle_details'


class MyPreferencesView(ProfileSectionView):
    serializer_class = PartnerPreferencesSerializer
    model_attr = 'partner_preferences'


class PhotoListUploadView(APIView):
    def get(self, request):
        photos = request.user.photos.all()
        return Response(UserPhotoSerializer(photos, many=True).data)

    def post(self, request):
        serializer = UserPhotoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class PhotoDetailView(APIView):
    def delete(self, request, pk):
        try:
            photo = request.user.photos.get(pk=pk)
            photo.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except UserPhoto.DoesNotExist:
            return Response({'error': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, pk):
        try:
            photo = request.user.photos.get(pk=pk)
        except UserPhoto.DoesNotExist:
            return Response({'error': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = UserPhotoSerializer(photo, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ProfileCompletionView(APIView):
    def get(self, request):
        profile = request.user.profile
        prefs = request.user.partner_preferences
        rel = request.user.religious_details
        lifestyle = request.user.lifestyle_details
        family = request.user.family_details

        sections = {
            'personal': profile.completion_percent,
            'family': 100 if family.family_type else 0,
            'religion': 100 if rel.nakshatra else 0,
            'lifestyle': 100 if lifestyle.diet else 0,
            'preferences': 100 if prefs.preferred_religions else 0,
            'photos': 100 if request.user.photos.exists() else 0,
        }
        overall = int(sum(sections.values()) / len(sections))
        return Response({'overall': overall, 'sections': sections})


# ──────────────────────────────────────────────────────────────
# PUBLIC PROFILE VIEW
# ──────────────────────────────────────────────────────────────

class PublicProfileView(APIView):
    def get(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'Profile not found.'}, status=status.HTTP_404_NOT_FOUND)
        # Record view interaction
        if request.user != user:
            Interaction.objects.get_or_create(
                sender=request.user,
                receiver=user,
                interaction_type='view',
            )
        return Response(PublicProfileSerializer(user).data)


# ──────────────────────────────────────────────────────────────
# ADMIN VIEWS
# ──────────────────────────────────────────────────────────────

class AdminUserListView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        status_filter = request.query_params.get('status', 'all')
        qs = User.objects.select_related('profile').order_by('-created_at')
        if status_filter == 'pending':
            qs = qs.filter(is_admin_approved=False, is_banned=False)
        elif status_filter == 'approved':
            qs = qs.filter(is_admin_approved=True, is_banned=False)
        elif status_filter == 'banned':
            qs = qs.filter(is_banned=True)
        return Response(AdminUserSerializer(qs, many=True).data)


class AdminUserActionView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, pk):
        action = request.data.get('action')
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

        if action == 'approve':
            user.is_admin_approved = True
            user.is_banned = False
            user.save(update_fields=['is_admin_approved', 'is_banned'])
        elif action == 'reject':
            user.is_admin_approved = False
            user.save(update_fields=['is_admin_approved'])
        elif action == 'ban':
            user.is_banned = True
            user.save(update_fields=['is_banned'])
        elif action == 'unban':
            user.is_banned = False
            user.save(update_fields=['is_banned'])
        else:
            return Response({'error': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'detail': f'User {action}d successfully.', 'user': AdminUserSerializer(user).data})


class AdminStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        from django.db.models import Count
        total_users = User.objects.count()
        pending_approval = User.objects.filter(is_admin_approved=False, is_banned=False).count()
        banned = User.objects.filter(is_banned=True).count()
        verified = User.objects.filter(email_verified=True).count()
        return Response({
            'total_users': total_users,
            'pending_approval': pending_approval,
            'banned': banned,
            'email_verified': verified,
        })
