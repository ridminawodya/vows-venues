"""
Category mapping + milestone templates for the Wedding Services flow.

Mirrors frontend/src/lib/servicePreferenceFields.ts's `norm()` and
frontend/src/app/proposal_consent/marriage_seeker/wedding-services/
page.tsx's VENDOR_CATEGORY_MAP — both keyed by the *normalized category
label* (e.g. ServiceCategory.label "Hotel Booking" -> "hotelbooking"), NOT
ServiceCategory.key (whose actual seeded values — "venue", "hall",
"planner", "dowry"... — don't line up with the label-based map at all).
Kept as a separate server-side copy rather than trusting the client, since
`vendor_category_for` here drives which packages a couple can browse and
which milestone template a vendor's offer gets.
"""

import re

# No scheduled-task infra (Celery is installed but never wired up — see
# engagements/views.py._expire_stale_holds) — a pencil-booking hold is
# lazily expired on read rather than by a background job.
HOLD_DURATION_HOURS = 72


def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


CATEGORY_VENDOR_MAP = {
    "hotelbooking": "Venue",
    "receptionhall": "Venue",
    "photography": "Photography",
    "catering": "Catering",
    "decorations": "Decoration",
    "musicdj": "Music",
    "weddingdress": "Dress",
    "jewellery": "Jewellery",
    "cake": "Cake",
    "transport": "Transport",
    "weddingplanner": "Planning",
}

# (title, day_offset_from_start) — vendor-category keyed.
MILESTONE_TEMPLATES = {
    "Photography": [
        ("Booking confirmed", 0),
        ("Pre-shoot", 7),
        ("Engagement shoot", 14),
        ("Wedding day shoot", 25),
        ("Editing & album delivery", 30),
    ],
    "Catering": [
        ("Booking confirmed", 0),
        ("Menu tasting", 7),
        ("Final headcount confirmed", 20),
        ("Wedding day service", 30),
    ],
    "Decoration": [
        ("Booking confirmed", 0),
        ("Theme & mockup approved", 10),
        ("Setup", 29),
        ("Event day", 30),
    ],
    "Venue": [
        ("Booking confirmed", 0),
        ("Site visit / walkthrough", 10),
        ("Final headcount & layout confirmed", 20),
        ("Event day", 30),
    ],
    "Cake": [
        ("Booking confirmed", 0),
        ("Tasting & design approved", 10),
        ("Baking", 28),
        ("Delivery", 30),
    ],
    "Dress": [
        ("Booking confirmed", 0),
        ("Measurements taken", 5),
        ("First fitting", 15),
        ("Final fitting & alterations", 27),
        ("Delivery", 30),
    ],
    "Jewellery": [
        ("Booking confirmed", 0),
        ("Design approved", 10),
        ("Crafting", 25),
        ("Delivery", 30),
    ],
    "Music": [
        ("Booking confirmed", 0),
        ("Playlist / setlist approved", 15),
        ("Sound check", 29),
        ("Event day", 30),
    ],
    "Transport": [
        ("Booking confirmed", 0),
        ("Route & vehicle confirmed", 15),
        ("Event day", 30),
    ],
    "Planning": [
        ("Booking confirmed", 0),
        ("Vendor coordination", 15),
        ("Final walkthrough", 25),
        ("Event day", 30),
    ],
    "Makeup": [
        ("Booking confirmed", 0),
        ("Trial session", 15),
        ("Event day", 30),
    ],
}

DEFAULT_MILESTONE_TEMPLATE = [
    ("Booking confirmed", 0),
    ("Preparation in progress", 15),
    ("Delivered", 30),
]


def _scale_offsets(template, timeline_days):
    """Templates above are authored against a 30-day timeline; scale
    proportionally so a vendor with a shorter/longer timeline still gets
    sensibly-spaced milestones."""
    scale = timeline_days / 30
    return [(title, round(offset * scale)) for title, offset in template]


def milestones_for(vendor_category, timeline_days):
    template = MILESTONE_TEMPLATES.get(vendor_category, DEFAULT_MILESTONE_TEMPLATE)
    return _scale_offsets(template, timeline_days)


def vendor_category_for(category_label):
    return CATEGORY_VENDOR_MAP.get(norm(category_label))
