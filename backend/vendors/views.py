import re

from rest_framework.generics import (
    ListAPIView,
    RetrieveUpdateDestroyAPIView,
    ListCreateAPIView
)
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.permissions import (
    AllowAny, IsAuthenticated, IsAuthenticatedOrReadOnly, BasePermission, SAFE_METHODS
)
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from django.db import transaction
from django.db import models as django_models
from django.db.models.deletion import ProtectedError

from .models import (
    ServiceAgent,
    ServicePackage,
    Availability,
    PortfolioImage,
    Review,
    Notification,
    VendorCategory
)

from .serializers import (
    ServiceAgentSerializer,
    ServicePackageSerializer,
    AvailabilitySerializer,
    PortfolioImageSerializer,
    ReviewSerializer,
    NotificationSerializer,
    VendorCategorySerializer
)


def _agent_of(obj):
    if isinstance(obj, ServiceAgent):
        return obj
    return getattr(obj, "agent", None) or getattr(obj, "vendor", None)


def _my_agent(request):
    """The ServiceAgent business record linked to the authenticated user, if any."""
    if not request.user or not request.user.is_authenticated:
        return None
    return ServiceAgent.objects.filter(user=request.user).first()


class IsAgentOwnerOrReadOnly(BasePermission):
    """Anyone can read a vendor's public listings; only the vendor's own
    linked account can create/edit/delete records under it."""

    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        if request.user.role in ("subadmin", "admin"):
            return True  # moderation actions (e.g. package approve/reject)
        agent = _agent_of(obj)
        return bool(agent) and agent.user_id == request.user.id


class IsStaffOrReadOnly(BasePermission):
    """Anyone can read; only subadmin/admin can create/edit/delete.
    Used for platform-level settings (e.g. vendor categories) that have
    no single "owner" to fall back on."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("subadmin", "admin")
        )

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


class IsAgentOwner(BasePermission):
    """Owner-only, no public read — for private vendor data (notifications)."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if request.user.role in ("subadmin", "admin"):
            return True
        agent = _agent_of(obj)
        return bool(agent) and agent.user_id == request.user.id


def _require_my_agent(request):
    agent = _my_agent(request)
    if not agent:
        raise PermissionDenied("You need a vendor profile linked to this account first.")
    return agent


# =========================
# Vendor Category APIs
# =========================
# Admin-managed category taxonomy. Read is public (marketplace/registration
# dropdowns), write is subadmin/admin only.

class VendorCategoryListCreateView(ListCreateAPIView):
    queryset = VendorCategory.objects.all()
    serializer_class = VendorCategorySerializer
    permission_classes = [IsStaffOrReadOnly]
    # This is a small, bounded, admin-managed list (not user-generated
    # content) — always return it in full rather than paginating, so
    # marketplace/registration dropdowns never silently lose categories
    # past the default PAGE_SIZE.
    pagination_class = None


class VendorCategoryDetailView(RetrieveUpdateDestroyAPIView):
    queryset = VendorCategory.objects.all()
    serializer_class = VendorCategorySerializer
    permission_classes = [IsStaffOrReadOnly]


# =========================
# Vendor APIs
# =========================

class VendorRegisterView(APIView):
    """
    POST /api/vendors/register/
    The "Join as a Vendor" signup — creates a User(role='agent') and its
    linked ServiceAgent business record in one step, then logs them in.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        from accounts.serializers import RegisterSerializer
        from accounts.views import issue_tokens

        data = request.data
        business_name = (data.get('business_name') or '').strip()
        contact = (data.get('contact') or '').strip()
        description = (data.get('description') or '').strip()
        category_names = [c.strip() for c in (data.get('category') or '').split(',') if c.strip()]
        category = ', '.join(category_names)

        errors = {}
        if not business_name:
            errors['business_name'] = ['This field is required.']
        if not contact:
            errors['contact'] = ['This field is required.']
        elif not re.match(r'^[0-9+\-\s()]{7,20}$', contact):
            errors['contact'] = ['Enter a valid phone number.']
        if not description:
            errors['description'] = ['This field is required.']
        if not category_names:
            errors['category'] = ['Select at least one service category.']
        else:
            valid_names = set(
                VendorCategory.objects.filter(name__in=category_names, is_active=True)
                .values_list('name', flat=True)
            )
            invalid = [c for c in category_names if c not in valid_names]
            if invalid:
                errors['category'] = [f"Not a recognised service category: {', '.join(invalid)}."]
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        serializer = RegisterSerializer(data={
            'first_name': data.get('first_name', ''),
            'last_name': data.get('last_name', ''),
            'email': data.get('email'),
            'phone': data.get('phone', ''),
            'role': 'agent',
            'password': data.get('password'),
            'confirm': data.get('confirm'),
        })
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            user = serializer.save()
            ServiceAgent.objects.create(
                user=user,
                name=business_name,
                category=category,
                contact=contact,
                description=description,
            )

        return Response(issue_tokens(user), status=status.HTTP_201_CREATED)


class VendorMeView(APIView):
    """GET /api/vendors/me/ — the logged-in vendor's own business record.
    Lets the vendor dashboard resolve its own ServiceAgent id instead of
    guessing/hardcoding one."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        agent = _my_agent(request)
        if not agent:
            return Response({"detail": "No vendor profile is linked to this account."}, status=404)
        return Response(ServiceAgentSerializer(agent).data)


class VendorDashboardStatsView(APIView):
    """
    GET /api/vendors/me/dashboard/
    Summary stats for the logged-in vendor's own dashboard overview.
    "Bookings"/"pending requests"/"revenue" are derived from this vendor's
    Engagement records (the real marketplace booking flow) and their linked
    Payment ledger entries, mirroring engagements.views.AdminSummaryView's
    status buckets but scoped to this vendor.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from django.db.models import Sum

        from engagements.models import Engagement
        from payments.models import Payment

        agent = _my_agent(request)
        if not agent:
            return Response({"detail": "No vendor profile is linked to this account."}, status=404)

        engagements = Engagement.objects.filter(agent=agent)
        pending_count = engagements.filter(
            status__in=[Engagement.STATUS_REQUESTED, Engagement.STATUS_OFFERED, Engagement.STATUS_HELD],
        ).count()
        booked_count = engagements.filter(
            status__in=[Engagement.STATUS_IN_PROGRESS, Engagement.STATUS_COMPLETED],
        ).count()

        # Vendor's own revenue is their payout (amount minus platform
        # commission), not the gross payment amount.
        revenue = Payment.objects.filter(
            engagement__agent=agent, status="completed",
        ).aggregate(total=Sum("vendor_payout_lkr"))["total"] or 0

        reviews = Review.objects.filter(agent=agent).order_by("-created_at")
        avg_rating = reviews.aggregate(avg=django_models.Avg("rating"))["avg"] or 0

        return Response({
            "vendor_id": agent.id,
            "vendor_name": agent.name,
            "total_bookings": booked_count,
            "pending_requests": pending_count,
            "total_revenue": float(revenue),
            "portfolio_images": PortfolioImage.objects.filter(agent=agent).count(),
            "average_rating": round(avg_rating, 1),
            "total_packages": ServicePackage.objects.filter(agent=agent).count(),
            "total_reviews": reviews.count(),
            "notifications": Notification.objects.filter(vendor=agent).count(),
            "unread_notifications": Notification.objects.filter(vendor=agent, is_read=False).count(),
            "recent_reviews": ReviewSerializer(reviews[:5], many=True).data,
        })


class VendorListView(ListAPIView):
    serializer_class = ServiceAgentSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ServiceAgent.objects.all()
        category = self.request.query_params.get("category")
        if category:
            queryset = queryset.filter(category=category)
        return queryset


class VendorDetailView(RetrieveUpdateDestroyAPIView):
    queryset = ServiceAgent.objects.all()
    serializer_class = ServiceAgentSerializer
    permission_classes = [IsAgentOwnerOrReadOnly]


# =========================
# Package APIs
# =========================

class PackageListCreateView(ListCreateAPIView):
    serializer_class = ServicePackageSerializer
    permission_classes = [IsAgentOwnerOrReadOnly]

    # Query params reserved for non-attribute filtering — anything else
    # passed alongside `category` is treated as an attribute filter under
    # that category (see the `attributes` JSONField comment on the model).
    _RESERVED_PARAMS = {"agent", "category", "page"}

    def get_queryset(self):
        qs = ServicePackage.objects.all()
        agent_id = self.request.query_params.get("agent")
        if agent_id:
            qs = qs.filter(agent_id=agent_id)

        # Deactivated packages stay hidden from everyone except the owning
        # vendor viewing their own dashboard (?agent=<their own id>), so they
        # can still see/reactivate them.
        my_agent = _my_agent(self.request)
        is_owner_view = bool(agent_id and my_agent and str(my_agent.id) == str(agent_id))
        if not is_owner_view:
            qs = qs.filter(is_active=True)

        category_key = self.request.query_params.get("category")
        if category_key:
            # Scope to the category itself first (attributes is only
            # reliably populated for packages that have real preference
            # answers under this key — plenty of real packages don't, e.g.
            # if the vendor skipped every optional field — so category
            # membership has to come from the free-text `category` field,
            # same as the matching system used before `attributes` existed).
            from wedding_services.models import ServiceCategory
            category = ServiceCategory.objects.filter(key=category_key).first()
            if category:
                qs = qs.filter(category__icontains=category.label)
            else:
                qs = qs.none()

            for key, value in self.request.query_params.items():
                if key in self._RESERVED_PARAMS or not value:
                    continue
                qs = qs.filter(**{f"attributes__{category_key}__{key}": value})

        return qs

    def perform_create(self, serializer):
        # Vendor packages go live immediately — no admin approval step.
        serializer.save(agent=_require_my_agent(self.request), status="approved")


class PackageDetailView(RetrieveUpdateDestroyAPIView):
    queryset = ServicePackage.objects.all()
    serializer_class = ServicePackageSerializer
    permission_classes = [IsAgentOwnerOrReadOnly]

    def perform_destroy(self, instance):
        from engagements.models import Engagement
        from proposals.models import ProposalItem

        has_bookings = (
            Engagement.objects.filter(package=instance).exists()
            or ProposalItem.objects.filter(package=instance).exists()
        )
        if has_bookings:
            raise ValidationError(
                "This package has bookings on it and can't be deleted. Deactivate it instead."
            )
        try:
            instance.delete()
        except ProtectedError:
            # Safety net for any reference this check didn't already catch
            # (ProposalItem.package is on_delete=PROTECT).
            raise ValidationError(
                "This package has bookings on it and can't be deleted. Deactivate it instead."
            )


# =========================
# Availability APIs
# =========================

class AvailabilityListCreateView(ListCreateAPIView):
    serializer_class = AvailabilitySerializer
    permission_classes = [IsAgentOwnerOrReadOnly]

    def get_queryset(self):
        qs = Availability.objects.all()
        agent_id = self.request.query_params.get("agent")
        if agent_id:
            qs = qs.filter(agent_id=agent_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(agent=_require_my_agent(self.request))


class AvailabilityDetailView(RetrieveUpdateDestroyAPIView):
    queryset = Availability.objects.all()
    serializer_class = AvailabilitySerializer
    permission_classes = [IsAgentOwnerOrReadOnly]


# =========================
# Portfolio APIs
# =========================

class PortfolioListCreateView(ListCreateAPIView):
    serializer_class = PortfolioImageSerializer
    permission_classes = [IsAgentOwnerOrReadOnly]

    def get_queryset(self):
        qs = PortfolioImage.objects.all()
        agent_id = self.request.query_params.get("agent")
        if agent_id:
            qs = qs.filter(agent_id=agent_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(agent=_require_my_agent(self.request))


class PortfolioDetailView(RetrieveUpdateDestroyAPIView):
    queryset = PortfolioImage.objects.all()
    serializer_class = PortfolioImageSerializer
    permission_classes = [IsAgentOwnerOrReadOnly]


# =========================
# Review APIs
# =========================
# NOTE: Review has no FK to the reviewing account (just a free-text
# customer_name) — anyone signed in can currently leave a review claiming
# to be anyone. That's a pre-existing schema gap (would need a migration
# adding a `reviewer` FK) — out of scope here; this only closes the
# "unauthenticated write" hole.

class ReviewListCreateView(ListCreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        qs = Review.objects.all()
        agent_id = self.request.query_params.get("agent")
        if agent_id:
            qs = qs.filter(agent_id=agent_id)
        return qs


class ReviewDetailView(RetrieveUpdateDestroyAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]


# =========================
# Notification APIs
# =========================
# Private to the owning vendor — never publicly listable.

class NotificationListCreateView(generics.ListCreateAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        agent = _my_agent(self.request)
        if not agent:
            return Notification.objects.none()
        return Notification.objects.filter(vendor=agent).order_by("-created_at")

    def perform_create(self, serializer):
        # Vendors can only ever notify themselves (e.g. "submitted for
        # review"). Staff (admin package-review actions, etc.) may target
        # any vendor explicitly via `vendor` in the request body — that's
        # the one legitimate case for a caller notifying someone else.
        if self.request.user.role in ("subadmin", "admin"):
            vendor_id = self.request.data.get("vendor")
            if not vendor_id:
                raise PermissionDenied("`vendor` is required when notifying as staff.")
            serializer.save(vendor_id=vendor_id)
        else:
            serializer.save(vendor=_require_my_agent(self.request))


class NotificationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAgentOwner]
