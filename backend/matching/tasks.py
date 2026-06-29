"""
Async Celery tasks:
  - recalculate_matches   : triggered when couple updates preferences
  - expire_pencil_bookings: periodic sweep for timed-out pencil bookings
"""
from celery import shared_task
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def recalculate_matches(self, couple_id: int):
    """
    Re-run the full matching engine for one couple.
    Called whenever preferences or profile change.
    """
    try:
        from accounts.models import CoupleProfile
        from matching.engine import run_matching

        couple = CoupleProfile.objects.get(pk=couple_id)
        results = run_matching(couple)
        logger.info("Recalculated %d scores for couple %s", len(results), couple.couple_id)
        return {"couple_id": couple_id, "scores_computed": len(results)}

    except Exception as exc:
        logger.error("recalculate_matches failed for couple %s: %s", couple_id, exc)
        raise self.retry(exc=exc)


@shared_task
def expire_pencil_bookings():
    """
    Periodic task (run every 15 min via Celery Beat).
    Finds pencil bookings past their expiry and cancels them.
    """
    from django.utils import timezone
    from proposals.models import Proposal

    expired = Proposal.objects.filter(
        status=Proposal.STATUS_PENCIL_BOOKED,
        pencil_expires_at__lt=timezone.now(),
    )
    count = expired.count()
    expired.update(status=Proposal.STATUS_CANCELLED)
    logger.info("Expired %d pencil bookings", count)
    return {"cancelled": count}


@shared_task
def process_form_response(form_response_id: int):
    """
    Process a single Google Form response row:
    - Parse fields from raw_data JSON
    - Create/update CoupleProfile + CouplePreference
    - Mark as processed
    """
    try:
        from matching.models import FormResponse, CouplePreference
        from accounts.models import CoupleProfile, User
        from django.db import transaction

        fr = FormResponse.objects.get(pk=form_response_id)
        if fr.processed:
            return {"skipped": True, "reason": "already processed"}

        data = fr.raw_data

        # ── Map form fields → model fields ──
        # Adjust these keys to match your actual Google Form column names
        FIELD_MAP = {
            "groom_name":       data.get("Groom's Full Name", ""),
            "bride_name":       data.get("Bride's Full Name", ""),
            "email":            data.get("Email Address", ""),
            "phone":            data.get("Contact Number", ""),
            "wedding_date":     data.get("Preferred Wedding Date", None),
            "guest_count":      int(data.get("Number of Guests", 0) or 0),
            "budget_min":       float(data.get("Budget Min (LKR)", 0) or 0),
            "budget_max":       float(data.get("Budget Max (LKR)", 0) or 0),
            "district":         data.get("District", ""),
            "special_notes":    data.get("Special Requirements", ""),
            # Preferences
            "req_religion":     data.get("Religion", ""),
            "req_caste":        data.get("Caste", ""),
            "prefers_outdoor":  data.get("Outdoor Ceremony", "").lower() == "yes",
            "prefers_traditional": data.get("Traditional Ceremony", "yes").lower() == "yes",
            "prefers_vegetarian":  data.get("Vegetarian Catering Needed", "").lower() == "yes",
            "prefers_live_music":  data.get("Live Music Preferred", "yes").lower() == "yes",
        }

        with transaction.atomic():
            groom_name_parts = FIELD_MAP["groom_name"].split()
            username = (FIELD_MAP["email"] or f"user_{fr.response_id}").lower()

            user, _ = User.objects.get_or_create(
                username=username,
                defaults={
                    "email":      FIELD_MAP["email"],
                    "first_name": groom_name_parts[0] if groom_name_parts else "",
                    "last_name":  " ".join(groom_name_parts[1:]) if len(groom_name_parts) > 1 else "",
                    "phone":      FIELD_MAP["phone"],
                    "role":       User.ROLE_COUPLE,
                },
            )

            # Generate couple_id
            couple_id = f"WL-{CoupleProfile.objects.count() + 1:04d}"

            profile, created = CoupleProfile.objects.get_or_create(
                groom=user,
                defaults={
                    "couple_id":     couple_id,
                    "bride_name":    FIELD_MAP["bride_name"],
                    "wedding_date":  FIELD_MAP["wedding_date"] or None,
                    "guest_count":   FIELD_MAP["guest_count"],
                    "budget_min":    FIELD_MAP["budget_min"],
                    "budget_max":    FIELD_MAP["budget_max"],
                    "district":      FIELD_MAP["district"],
                    "special_notes": FIELD_MAP["special_notes"],
                },
            )

            CouplePreference.objects.update_or_create(
                couple=profile,
                defaults={
                    "req_religion":       FIELD_MAP["req_religion"],
                    "req_caste":          FIELD_MAP["req_caste"],
                    "prefers_outdoor":    FIELD_MAP["prefers_outdoor"],
                    "prefers_traditional": FIELD_MAP["prefers_traditional"],
                    "prefers_vegetarian": FIELD_MAP["prefers_vegetarian"],
                    "prefers_live_music": FIELD_MAP["prefers_live_music"],
                },
            )

            fr.processed      = True
            fr.couple_profile = profile
            fr.save()

        # Trigger async matching
        recalculate_matches.delay(profile.pk)

        return {"created": created, "couple_id": profile.couple_id}

    except Exception as exc:
        logger.error("process_form_response failed: %s", exc)
        raise
