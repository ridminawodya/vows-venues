from rest_framework import serializers

from vendors.models import ServiceAgent, ServicePackage, Review
from wedding_services.models import Couple, ServiceCategory, WeddingEvent

from .models import ChecklistItem, ChecklistRequest, Engagement, Milestone


def _full_name(user):
    return user.get_full_name() or user.email


class EngagementCoupleSerializer(serializers.ModelSerializer):
    partner_one_name = serializers.SerializerMethodField()
    partner_two_name = serializers.SerializerMethodField()
    wedding_date = serializers.SerializerMethodField()

    class Meta:
        model = Couple
        fields = ["id", "partner_one_name", "partner_two_name", "wedding_date"]

    def get_partner_one_name(self, obj):
        return _full_name(obj.user_one)

    def get_partner_two_name(self, obj):
        return _full_name(obj.user_two)

    def get_wedding_date(self, obj):
        # Live lookup, not a copied/frozen value — reflects whatever the
        # couple most recently saved via the requirement form (see
        # wedding_services.WeddingEventViewSet.perform_create's upsert),
        # so a vendor viewing an older engagement still sees the current date.
        event = obj.wedding_events.filter(event_type="wedding").first()
        return event.event_date if event else None


class EngagementVendorSerializer(serializers.ModelSerializer):
    """Public-safe subset of ServiceAgent — no bank details. `user_id` is
    exposed so the couple can report this vendor's account (accounts.Report
    is keyed by User, not ServiceAgent)."""

    user_id = serializers.IntegerField(read_only=True, allow_null=True)

    class Meta:
        model = ServiceAgent
        fields = ["id", "name", "category", "contact", "description", "verified", "user_id"]


class EngagementPackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServicePackage
        fields = ["id", "name", "price", "description", "inclusions", "delivery_time", "image"]


class EngagementCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCategory
        fields = ["id", "key", "label", "icon"]


class MilestoneSerializer(serializers.ModelSerializer):
    due_date = serializers.ReadOnlyField()

    class Meta:
        model = Milestone
        fields = ["id", "title", "order", "due_offset_days", "due_date", "status", "completed_at"]


class ChecklistItemSerializer(serializers.ModelSerializer):
    is_done = serializers.SerializerMethodField()

    class Meta:
        model = ChecklistItem
        fields = [
            "id", "title", "kind", "responsible", "added_by", "is_done", "done_at", "comment", "created_at",
            "requires_details", "guest_count", "details_notes",
        ]

    def get_is_done(self, obj):
        # Payment items mirror the engagement's real payment flags rather
        # than their own stored value, so there's one source of truth for
        # "did they actually pay" — see ChecklistItem's docstring.
        if obj.kind == ChecklistItem.KIND_PAYMENT_ADVANCE:
            return obj.engagement.advance_paid
        if obj.kind == ChecklistItem.KIND_PAYMENT_BALANCE:
            return obj.engagement.balance_paid
        return obj.is_done


class ChecklistRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChecklistRequest
        fields = ["id", "message", "status", "resulting_item_id", "created_at"]


class EngagementReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["id", "rating", "comment", "customer_name", "created_at"]


class EngagementSerializer(serializers.ModelSerializer):
    agent = EngagementVendorSerializer(read_only=True)
    package = EngagementPackageSerializer(read_only=True)
    category = EngagementCategorySerializer(read_only=True)
    couple = EngagementCoupleSerializer(read_only=True)
    milestones = MilestoneSerializer(many=True, read_only=True)
    checklist_items = ChecklistItemSerializer(many=True, read_only=True)
    requests = ChecklistRequestSerializer(many=True, read_only=True)
    review = EngagementReviewSerializer(read_only=True)

    class Meta:
        model = Engagement
        fields = [
            "id", "category", "agent", "package", "couple",
            "status", "customization_notes", "offer_notes", "hold_expires_at",
            "total_amount", "advance_amount", "balance_amount",
            "advance_paid", "balance_paid", "timeline_days",
            "start_date", "due_date", "created_at", "milestones", "checklist_items",
            "requests", "review",
        ]
