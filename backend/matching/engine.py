"""
WeddingLink Matching Engine
===========================
Scores VendorPackages against a CoupleProfile's preferences.

Pipeline
--------
1. Candidate pool   — all active packages, excluding already-confirmed bookings
2. Hard filter      — eliminate packages that violate boolean constraints
3. Soft scorer      — weighted similarity per dimension (0–1)
4. Final aggregation — weighted sum → final_score cached in VendorScore

Score formula
-------------
    final_score = Σ(weight_i × dim_score_i) / Σ(weight_i)

All scores and weights are floats in [0, 1].
"""

from __future__ import annotations
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from accounts.models import CoupleProfile
    from matching.models import CouplePreference
    from vendors.models import VendorPackage


# ── Dimension scorers ───────────────────────────────────────────────────────

def _score_budget(pkg: "VendorPackage", pref: "CouplePreference") -> float:
    """
    1.0  if price ≤ budget_max * category_fraction
    Degrades linearly to 0.0 at 2× budget.
    """
    budget_max = float(pref.couple.budget_max or 0)
    if budget_max == 0:
        return 0.5  # no budget set — neutral
    price = float(pkg.price)
    # Each category is ~20 % of total budget
    category_budget = budget_max * 0.22
    if price <= category_budget:
        return 1.0
    # Linear decay: 0 % overrun = 1.0, 100 % overrun = 0.0
    overrun = (price - category_budget) / category_budget
    return max(0.0, 1.0 - overrun)


def _score_venue_capacity(pkg: "VendorPackage", pref: "CouplePreference") -> float:
    """Package pax_count vs couple's guest_count."""
    if pkg.vendor.category.name != "Venue":
        return 1.0   # not applicable — perfect pass
    pax = pkg.pax_count or 0
    guests = pref.couple.guest_count or 0
    if guests == 0:
        return 0.5
    if pax >= guests:
        # Bonus for having extra room (up to 20 % extra is ideal, more = overkill)
        ratio = pax / guests
        if ratio <= 1.2:
            return 1.0
        return max(0.7, 1.0 - (ratio - 1.2) * 0.3)
    # Venue too small
    ratio = pax / guests
    return max(0.0, ratio)


def _score_catering_style(pkg: "VendorPackage", pref: "CouplePreference") -> float:
    """Penalise if couple prefers vegetarian but package name doesn't mention it."""
    if pkg.vendor.category.name != "Catering":
        return 1.0
    if pref.prefers_vegetarian:
        detail_lower = (pkg.detail + " " + pkg.name).lower()
        if any(kw in detail_lower for kw in ["veg", "vegetarian", "plant"]):
            return 1.0
        return 0.5
    return 1.0


def _score_outdoor(pkg: "VendorPackage", pref: "CouplePreference") -> float:
    """Venue outdoor preference."""
    if pkg.vendor.category.name != "Venue":
        return 1.0
    detail_lower = (pkg.detail + " " + pkg.name + " " + pkg.vendor.description).lower()
    is_outdoor = any(kw in detail_lower for kw in ["outdoor", "garden", "open"])
    if pref.prefers_outdoor == is_outdoor:
        return 1.0
    return 0.6


def _score_live_music(pkg: "VendorPackage", pref: "CouplePreference") -> float:
    """Music — live band vs DJ preference."""
    if pkg.vendor.category.name != "Music":
        return 1.0
    detail_lower = (pkg.detail + " " + pkg.name + " " + pkg.vendor.description).lower()
    is_live = any(kw in detail_lower for kw in ["band", "orchestra", "live", "ensemble"])
    if pref.prefers_live_music == is_live:
        return 1.0
    return 0.55


def _score_traditional(pkg: "VendorPackage", pref: "CouplePreference") -> float:
    """Traditional vs modern ceremony style hint."""
    if pkg.vendor.category.name not in ("Decor", "Photography"):
        return 1.0
    detail_lower = (pkg.detail + " " + pkg.name + " " + pkg.vendor.description).lower()
    is_traditional = any(kw in detail_lower for kw in ["traditional", "classic", "heritage", "cultural"])
    if pref.prefers_traditional == is_traditional:
        return 1.0
    return 0.65


def _score_district(pkg: "VendorPackage", pref: "CouplePreference") -> float:
    """Prefer vendors in the same district as the couple."""
    if not pref.couple.district or not pkg.vendor.district:
        return 0.8   # unknown — slight neutral penalty
    if pref.couple.district.lower() == pkg.vendor.district.lower():
        return 1.0
    return 0.7


# ── Hard filter ─────────────────────────────────────────────────────────────

def _hard_filter(pkg: "VendorPackage", pref: "CouplePreference") -> tuple[bool, dict]:
    """
    Returns (passes: bool, reasons: dict).
    Any False = eliminate from results.
    """
    reasons = {}

    # Budget hard cap (> 3× expected category share is hard fail)
    budget_max = float(pref.couple.budget_max or 0)
    if budget_max > 0:
        category_limit = budget_max * 0.22 * 3
        if float(pkg.price) > category_limit:
            reasons["budget"] = "price exceeds hard budget cap"
            return False, reasons

    # Venue capacity hard fail if venue < 80 % of guests
    if pkg.vendor.category.name == "Venue":
        pax = pkg.pax_count or 0
        guests = pref.couple.guest_count or 0
        if guests > 0 and pax < guests * 0.8:
            reasons["capacity"] = f"venue holds {pax}, need {guests}"
            return False, reasons

    # District constraint
    if pref.req_district:
        if pkg.vendor.district and pkg.vendor.district.lower() != pref.req_district.lower():
            reasons["district"] = "vendor not in required district"
            return False, reasons

    return True, reasons


# ── Main scorer ─────────────────────────────────────────────────────────────

def score_package(pkg: "VendorPackage", pref: "CouplePreference") -> dict:
    """
    Returns a score dict:
    {
        "hard_pass": bool,
        "hard_fail_reasons": dict,
        "soft_score": float,     # 0–1
        "final_score": float,    # 0–1
        "breakdown": {           # per-dimension scores × weights
            "budget":   {"score": 0.9, "weight": 0.7, "weighted": 0.63},
            "capacity": {"score": 1.0, "weight": 0.5, "weighted": 0.50},
            ...
        }
    }
    """
    hard_pass, fail_reasons = _hard_filter(pkg, pref)

    if not hard_pass:
        return {
            "hard_pass": False,
            "hard_fail_reasons": fail_reasons,
            "soft_score": 0.0,
            "final_score": 0.0,
            "breakdown": {},
        }

    # Dimension scores + weights from preference
    cat = pkg.vendor.category.name
    dimensions = [
        ("budget",    _score_budget(pkg, pref),           pref.w_budget_strict),
        ("capacity",  _score_venue_capacity(pkg, pref),   pref.w_venue_capacity   if cat == "Venue"       else 0.3),
        ("catering",  _score_catering_style(pkg, pref),   pref.w_catering_style   if cat == "Catering"    else 0.1),
        ("outdoor",   _score_outdoor(pkg, pref),          0.4                     if cat == "Venue"       else 0.0),
        ("live_music",_score_live_music(pkg, pref),       0.5                     if cat == "Music"       else 0.0),
        ("traditional",_score_traditional(pkg, pref),     0.4                     if cat in ("Decor","Photography") else 0.0),
        ("district",  _score_district(pkg, pref),         0.3),
    ]

    total_weight = sum(w for _, _, w in dimensions)
    if total_weight == 0:
        return {"hard_pass": True, "hard_fail_reasons": {}, "soft_score": 0.5, "final_score": 0.5, "breakdown": {}}

    weighted_sum = sum(score * w for _, score, w in dimensions)
    soft_score   = weighted_sum / total_weight

    breakdown = {
        dim: {
            "score":    round(score, 4),
            "weight":   round(w, 4),
            "weighted": round(score * w, 4),
        }
        for dim, score, w in dimensions if w > 0
    }

    return {
        "hard_pass":         True,
        "hard_fail_reasons": {},
        "soft_score":        round(soft_score, 4),
        "final_score":       round(soft_score, 4),   # extend here for horoscope layer
        "breakdown":         breakdown,
    }


# ── Batch scorer (called from Celery task) ───────────────────────────────────

def run_matching(couple: "CoupleProfile") -> list[dict]:
    """
    Score all active packages for a couple.
    Returns list of result dicts sorted by final_score desc.
    Persists to VendorScore table.
    """
    from vendors.models import VendorPackage
    from matching.models import VendorScore, CouplePreference

    try:
        pref = couple.preferences
    except CouplePreference.DoesNotExist:
        return []

    packages = VendorPackage.objects.filter(is_active=True).select_related(
        "vendor", "vendor__category"
    )

    results = []
    for pkg in packages:
        result = score_package(pkg, pref)
        # Upsert VendorScore
        VendorScore.objects.update_or_create(
            couple=couple,
            package=pkg,
            defaults={
                "hard_pass":      result["hard_pass"],
                "soft_score":     result["soft_score"],
                "final_score":    result["final_score"],
                "score_breakdown": result["breakdown"],
            },
        )
        if result["hard_pass"]:
            results.append({
                "package_id":   pkg.id,
                "package_name": pkg.name,
                "vendor_name":  pkg.vendor.name,
                "category":     pkg.vendor.category.name,
                "price":        float(pkg.price),
                "final_score":  result["final_score"],
                "breakdown":    result["breakdown"],
            })

    results.sort(key=lambda r: r["final_score"], reverse=True)
    return results
