import json
import logging
from decimal import Decimal
from datetime import datetime
from django.db.models import Q
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.shortcuts import get_object_or_404
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.utils.dateparse import parse_date

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status as drf_status

from django.contrib.auth import get_user_model

from .models import CustomerRequirement, VendorPackage, CoupleProfile
from .matching import recommend_packages
from .serializers import CoupleProposalSerializer
from profiles.models import Profile, MatchInterest

User = get_user_model()


logger = logging.getLogger(__name__)


# ==========================================================
# VALIDATION
# ==========================================================

def validate_wedding_request_data(data):

    errors = []
    cleaned = {}

    # Full name
    full_name = data.get("fullName", "").strip()
    if not full_name or len(full_name) < 2:
        errors.append("Full name is required.")
    else:
        cleaned["full_name"] = full_name

    # Email
    email = data.get("email", "").strip().lower()
    try:
        validate_email(email)
        cleaned["email"] = email
    except ValidationError:
        errors.append("Invalid email address.")

    # Phone
    phone = data.get("phone", "").strip()
    if len(phone.replace("+", "").replace("-", "").replace(" ", "")) < 10:
        errors.append("Phone number must contain 10 digits.")
    else:
        cleaned["phone"] = phone

    # Wedding date
    date_value = data.get("weddingDate", "")
    wedding_date = parse_date(date_value)
    if not wedding_date:
        errors.append("Invalid wedding date.")
    elif wedding_date < datetime.now().date():
        errors.append("Wedding date cannot be in the past.")
    else:
        cleaned["wedding_date"] = wedding_date

    # Location
    location = data.get("location", "").strip()
    if not location:
        errors.append("Location required.")
    else:
        cleaned["location"] = location

    # Guest count
    try:
        guest_count = int(data.get("guestCount", 0))
        if guest_count <= 0:
            errors.append("Guest count must be greater than 0.")
        else:
            cleaned["guest_count"] = guest_count
    except Exception:
        errors.append("Invalid guest count.")

    # Budget
    try:
        budget = Decimal(str(data.get("budget", 0)))
        if budget <= 0:
            errors.append("Budget must be greater than 0.")
        else:
            cleaned["budget"] = budget
    except Exception:
        errors.append("Invalid budget.")

    # Optional fields
    cleaned["wedding_style"] = data.get("weddingStyle", "Traditional")
    cleaned["meal_type"] = data.get("mealType", "Buffet")
    cleaned["notes"] = data.get("notes", "")

    # Services
    services = [
        "venue", "catering", "photography", "decoration", "music",
        "makeup", "transport", "cake", "dress", "jewellery", "planner", "hall",
    ]
    for service in services:
        cleaned[service] = bool(data.get(service, False))

    return (len(errors) == 0, " | ".join(errors), cleaned)


# ==========================================================
# 1. SAVE CUSTOMER REQUEST
# ==========================================================

@csrf_exempt
@require_http_methods(["POST"])
def wedding_request(request):
    try:
        data = json.loads(request.body)
    except Exception:
        return JsonResponse({"status": "error", "message": "Invalid JSON"}, status=400)

    valid, message, cleaned = validate_wedding_request_data(data)
    if not valid:
        return JsonResponse({"status": "error", "message": message}, status=400)

    try:
        # Best-effort — this endpoint is a plain (non-DRF) view with no auth
        # requirement, so request.user is only ever populated for
        # session-authenticated callers (e.g. admin), not JWT bearer calls.
        submitter = request.user if getattr(request, 'user', None) and request.user.is_authenticated else None
        customer = CustomerRequirement.objects.create(user=submitter, **cleaned)
        return JsonResponse({
            "status": "success",
            "message": "Wedding request saved successfully!",
            "data": {"id": customer.id, "name": customer.full_name, "status": customer.status},
        }, status=201)
    except Exception as e:
        logger.error(e)
        return JsonResponse({"status": "error", "message": str(e)}, status=500)


# ==========================================================
# 2. DASHBOARD
# ==========================================================

@require_http_methods(["GET"])
def dashboard(request):
    return JsonResponse({
        "status": "success",
        "data": {
            "total_bookings": CustomerRequirement.objects.count(),
            "pending_bookings": CustomerRequirement.objects.filter(status="Pending").count(),
            "confirmed_bookings": CustomerRequirement.objects.filter(status="Assigned").count(),
            "total_packages": VendorPackage.objects.count(),
            "approved_packages": VendorPackage.objects.filter(status="Approved").count(),
        },
    })


# ==========================================================
# 3. CUSTOMER LIST
# ==========================================================

@require_http_methods(["GET"])
def list_customers(request):
    customers = CustomerRequirement.objects.all().order_by("-submitted_at")
    data = []
    for c in customers:
        data.append({
            "id": c.id,
            "full_name": c.full_name,
            "email": c.email,
            "phone": c.phone,
            "location": c.location,
            "budget": float(c.budget),
            "guest_count": c.guest_count,
            "wedding_date": c.wedding_date.isoformat() if c.wedding_date else None,
            "submitted_at": c.submitted_at.isoformat() if c.submitted_at else None,
            "status": c.status,
            "assigned_package_id": c.assigned_package.id if c.assigned_package else None,
            "assigned_package": c.assigned_package.package_name if c.assigned_package else None,
        })
    return JsonResponse({"status": "success", "customers": data})


# ==========================================================
# 4. MATCH PACKAGES
# ==========================================================

@require_http_methods(["GET"])
def package_matching(request, customer_id):
    customer = get_object_or_404(CustomerRequirement, id=customer_id)
    results = recommend_packages(customer, top_n=3)
    output = []
    for item in results:
        pkg = item["package"]
        output.append({
            "package_id": pkg.id,
            "package_name": pkg.package_name,
            "vendor": pkg.vendor_name,
            "score": item["score"],
        })
    return JsonResponse({"status": "success", "matches": output})


# ==========================================================
# 5. ASSIGN PACKAGE
# ==========================================================

@csrf_exempt
@require_http_methods(["POST"])
def assign_package(request, customer_id):
    data = json.loads(request.body)
    package_id = data.get("package_id")
    customer = get_object_or_404(CustomerRequirement, id=customer_id)
    package = get_object_or_404(VendorPackage, id=package_id, status="Approved")
    customer.assigned_package = package
    customer.status = "Assigned"
    customer.save()
    return JsonResponse({"status": "success", "message": "Package assigned successfully"})


# ==========================================================
# 6. LIST PACKAGES
# ==========================================================

@require_http_methods(["GET"])
def list_packages(request):
    packages = VendorPackage.objects.all()
    data = []
    for p in packages:
        data.append({
            "id": p.id,
            "vendor_name": p.vendor_name,
            "package_name": p.package_name,
            "price": float(p.price),
            "location": p.location,
            "rating": p.rating,
            "status": p.status,
        })
    return JsonResponse({"status": "success", "packages": data})


# ==========================================================
# 7. MANAGE PACKAGE
# ==========================================================

@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def manage_package(request, package_id):
    package = get_object_or_404(VendorPackage, id=package_id)
    if request.method == "DELETE":
        package.delete()
        return JsonResponse({"status": "success", "message": "Package deleted"})
    data = json.loads(request.body)
    package.status = data.get("status", package.status)
    package.save()
    return JsonResponse({"status": "success", "message": "Package updated"})


# ==========================================================
# PHASE 2 — COUPLE PROPOSAL FLOW (DRF-based, coexists with the
# plain-Django views above without conflict)
# ==========================================================

def _mutual_contact_unlocked(profile_a, profile_b):
    """True if there's a paid, unlocked MatchInterest between these two
    profiles in EITHER direction. Chat/contact unlock is one-directional
    (only the initiator pays) — either side of that match may propose,
    not just whoever happened to send the original interest."""
    interest = MatchInterest.objects.filter(
        Q(initiator=profile_a, target=profile_b) | Q(initiator=profile_b, target=profile_a)
    ).first()
    return bool(interest and interest.contact_unlocked)


class ProposeCoupleView(APIView):
    """
    POST /api/couple-profile/propose/
    Body: { "target_profile_id": <profiles.Profile id> }
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        me_profile = get_object_or_404(Profile, user=request.user)
        target_profile_id = request.data.get('target_profile_id')
        if not target_profile_id:
            return Response({'error': 'target_profile_id is required'}, status=drf_status.HTTP_400_BAD_REQUEST)
        target_profile = get_object_or_404(Profile, pk=target_profile_id)

        if not _mutual_contact_unlocked(me_profile, target_profile):
            return Response(
                {'error': 'You can only propose to plan a wedding with a mutual, unlocked match.'},
                status=drf_status.HTTP_403_FORBIDDEN,
            )

        if CoupleProfile.objects.filter(user=request.user).exists():
            return Response({'error': 'You already have an active couple proposal.'}, status=drf_status.HTTP_400_BAD_REQUEST)

        if CoupleProfile.objects.filter(partner_user=target_profile.user, status__in=['pending', 'confirmed']).exists():
            return Response({'error': 'That person already has a pending or confirmed couple proposal.'}, status=drf_status.HTTP_400_BAD_REQUEST)

        couple = CoupleProfile.objects.create(
            user=request.user,
            partner_user=target_profile.user,
            couple_id=CoupleProfile.generate_couple_id(),
            status='pending',
        )
        # The requester who just created this proposal is always the
        # initiator — without these, PartnerCard falls back to treating
        # `am_i_initiator` as falsy and immediately shows its own proposal
        # back to itself as "X invited you, Accept/Decline" instead of
        # "Waiting for X to accept your invite" (see MyCoupleProfileView,
        # which sets these the same way on every subsequent GET).
        data = CoupleProposalSerializer(couple, context={'request': request}).data
        data['exists'] = True
        data['am_i_initiator'] = True
        return Response(data, status=drf_status.HTTP_201_CREATED)


class InviteCoupleView(APIView):
    """
    POST /api/couple-profile/invite/
    Body: { "partner_email": "..." }
    Direct partner invite for wedding-only accounts that skipped
    matchmaking entirely — same CoupleProfile pending/confirm/decline
    flow as ProposeCoupleView, just without the mutual-match requirement
    (there's no MatchInterest to check since these two never matched).

    partner_email doesn't need an existing account: if none exists yet,
    the invite is stored with partner_user=None + a partner_email
    snapshot, and accounts.views.register()/google_auth() link it up
    automatically the moment someone registers with that exact email.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        partner_email = (request.data.get('partner_email') or '').strip()
        if not partner_email:
            return Response({'error': 'partner_email is required'}, status=drf_status.HTTP_400_BAD_REQUEST)

        if partner_email.lower() == request.user.email.lower():
            return Response({'error': 'You cannot invite yourself.'}, status=drf_status.HTTP_400_BAD_REQUEST)

        if CoupleProfile.objects.filter(user=request.user).exists():
            return Response({'error': 'You already have an active couple proposal.'}, status=drf_status.HTTP_400_BAD_REQUEST)

        partner_user = User.objects.filter(email__iexact=partner_email).first()

        if partner_user:
            if CoupleProfile.objects.filter(partner_user=partner_user, status__in=['pending', 'confirmed']).exists():
                return Response({'error': 'That person already has a pending or confirmed couple proposal.'}, status=drf_status.HTTP_400_BAD_REQUEST)
        else:
            if CoupleProfile.objects.filter(partner_user__isnull=True, partner_email__iexact=partner_email, status='pending').exists():
                return Response({'error': 'That email already has a pending invite waiting.'}, status=drf_status.HTTP_400_BAD_REQUEST)

        couple = CoupleProfile.objects.create(
            user=request.user,
            partner_user=partner_user,
            partner_email='' if partner_user else partner_email,
            couple_id=CoupleProfile.generate_couple_id(),
            status='pending',
        )

        inviter_name = f'{request.user.first_name} {request.user.last_name}'.strip() or request.user.email
        try:
            if partner_user:
                send_mail(
                    subject=f'{inviter_name} invited you to plan your wedding on Vows & Venues',
                    message=(
                        f'{inviter_name} ({request.user.email}) has invited you to be their wedding partner '
                        f'on Vows & Venues.\n\n'
                        f'Sign in to your account and open "My Partner" under Wedding Services to accept or '
                        f'decline this invite. Once you accept, you\'ll both see the same shared wedding dashboard.'
                    ),
                    from_email=None,
                    recipient_list=[partner_user.email],
                    fail_silently=False,
                )
            else:
                send_mail(
                    subject=f'{inviter_name} invited you to plan your wedding on Vows & Venues',
                    message=(
                        f'{inviter_name} ({request.user.email}) has invited you to be their wedding partner '
                        f'on Vows & Venues.\n\n'
                        f"You don't have an account yet — sign up using this exact email address "
                        f'({partner_email}) and you\'ll be linked up automatically, landing straight on '
                        f'your shared wedding dashboard.\n\n'
                        f'Sign up here: http://localhost:3000/proposal_consent/marriage_seeker/register'
                    ),
                    from_email=None,
                    recipient_list=[partner_email],
                    fail_silently=False,
                )
        except Exception:
            # The invite itself is already saved — don't fail the whole
            # request over a flaky mail send; the partner can still see the
            # pending invite next time they log in (or sign up, and get
            # linked automatically).
            logger.exception('Failed to send couple-invite email to %s', partner_email)

        # See the matching comment in ProposeCoupleView — without these the
        # frontend shows the inviter's own invite back to them as "X
        # invited you" instead of "waiting for X to accept".
        data = CoupleProposalSerializer(couple, context={'request': request}).data
        data['exists'] = True
        data['am_i_initiator'] = True
        return Response(data, status=drf_status.HTTP_201_CREATED)


class PendingCoupleProposalsView(APIView):
    """GET /api/couple-profile/pending/ — proposals awaiting MY response."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        proposals = CoupleProfile.objects.filter(partner_user=request.user, status='pending')
        return Response(
            CoupleProposalSerializer(proposals, many=True, context={'request': request}).data
        )


class ConfirmCoupleView(APIView):
    """POST /api/couple-profile/<id>/confirm/ — only the invited partner can call this."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        couple = get_object_or_404(CoupleProfile, pk=pk, status='pending')
        if couple.partner_user_id != request.user.id:
            return Response({'error': 'Only the invited partner can confirm this.'}, status=drf_status.HTTP_403_FORBIDDEN)

        initiator_profile = Profile.objects.filter(user=couple.user).first()
        partner_profile = Profile.objects.filter(user=couple.partner_user).first()

        if initiator_profile and initiator_profile.gender == 'female':
            couple.bride_name, couple.bride_email = initiator_profile.full_name, couple.user.email
            couple.groom_name = partner_profile.full_name if partner_profile else ''
            couple.groom_email = couple.partner_user.email
        else:
            couple.groom_name = initiator_profile.full_name if initiator_profile else ''
            couple.groom_email = couple.user.email
            couple.bride_name = partner_profile.full_name if partner_profile else ''
            couple.bride_email = couple.partner_user.email

        couple.status = 'confirmed'
        couple.save()

        # wedding_services (vendor booking / requirement-form unlock) reads
        # couple status from its own Couple model, not this one — keep them
        # in sync so confirmed matchmaking couples actually unlock there.
        from wedding_services.models import Couple as ServicesCouple
        ServicesCouple.objects.update_or_create(
            user_one=couple.user, user_two=couple.partner_user,
            defaults={'couple_profile': couple},
        )

        # Give the Chat page something real to read immediately — wedding-only
        # couples (formed via direct invite, not matchmaking) never go
        # through the MatchInterest contact_unlocked flow that normally
        # creates this, so confirmation is the only place to do it for them.
        from profiles.views import _ensure_conversation
        _ensure_conversation(couple.user, couple.partner_user)

        return Response(
            CoupleProposalSerializer(couple, context={'request': request}).data
        )


class DeclineCoupleView(APIView):
    """POST /api/couple-profile/<id>/decline/ — either side can back out while pending."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        couple = get_object_or_404(CoupleProfile, pk=pk, status='pending')
        if request.user.id not in (couple.user_id, couple.partner_user_id):
            return Response({'error': 'Not part of this proposal.'}, status=drf_status.HTTP_403_FORBIDDEN)
        couple.delete()
        return Response({'message': 'Proposal declined.'})


class MyCoupleProfileView(APIView):
    """
    GET /api/couple-profile/mine/
    Returns the logged-in user's own CoupleProfile (as either the
    initiator or the invited partner), or {"exists": false} if they
    don't have one. Used by the Couple Room page to know whether to
    show the propose button, a 'waiting for confirmation' state, or
    redirect straight to the main dashboard because it's already
    confirmed.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        couple = CoupleProfile.objects.filter(
            Q(user=request.user) | Q(partner_user=request.user)
        ).first()
        if not couple:
            return Response({'exists': False})
        data = CoupleProposalSerializer(couple, context={'request': request}).data
        data['exists'] = True
        data['am_i_initiator'] = couple.user_id == request.user.id
        return Response(data)