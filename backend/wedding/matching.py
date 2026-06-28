# wedding/matching.py
"""
Package Matching Algorithm
──────────────────────────
Matches customer wedding requirements with vendor packages
using weighted scoring based on service overlap and constraints.

Scoring Breakdown:
  1. Service matching: Check if customer needs service AND vendor offers it
  2. Budget: Package must be <= customer's budget
  3. Capacity: Package must accommodate guest count
  4. Location: Bonus if locations match
"""

import logging
from .models import VendorPackage, CustomerRequirement
from .weights import WEIGHTS, TOTAL_SCORE

logger = logging.getLogger(__name__)

# Services to compare
SERVICE_FIELDS = [
    "venue",
    "catering",
    "photography",
    "decoration",
    "music",
    "makeup",
    "transport",
    "cake",
    "dress",
    "jewellery",
    "planner",
    "hall",
]


def calculate_score(customer: CustomerRequirement, package: VendorPackage, debug: bool = False) -> dict:
    """
    Calculate matching score between one customer and one vendor package.
    
    Args:
        customer: CustomerRequirement instance
        package: VendorPackage instance
        debug: If True, returns detailed scoring breakdown
    
    Returns:
        dict with keys: {
            'total_score': int (0-130),
            'match_pct': float (0-100%),
            'service_score': int,
            'budget_score': int,
            'capacity_score': int,
            'location_score': int,
            'breakdown': dict (only if debug=True)
        }
    """
    score = 0
    breakdown = {} if debug else None

    # ─────────────────────────────────────────────────────────────────────
    # 1. Service Matching
    # ─────────────────────────────────────────────────────────────────────
    # Only award points if:
    #   - Customer requested the service AND
    #   - Package offers the service
    service_score = 0
    if debug:
        breakdown['services'] = {}
    
    for service in SERVICE_FIELDS:
        customer_need = getattr(customer, service, False)
        package_offer = getattr(package, service, False)

        if customer_need and package_offer:
            points = WEIGHTS[service]
            service_score += points
            if debug:
                breakdown['services'][service] = {
                    'requested': customer_need,
                    'offered': package_offer,
                    'points': points
                }

    score += service_score

    # ─────────────────────────────────────────────────────────────────────
    # 2. Budget Constraint
    # ─────────────────────────────────────────────────────────────────────
    # Award points if package price is within budget
    budget_score = 0
    if package.price <= customer.budget:
        budget_score = WEIGHTS["budget"]
        score += budget_score
    
    if debug:
        breakdown['budget'] = {
            'customer_budget': customer.budget,
            'package_price': package.price,
            'within_budget': package.price <= customer.budget,
            'points': budget_score
        }

    # ─────────────────────────────────────────────────────────────────────
    # 3. Capacity Constraint
    # ─────────────────────────────────────────────────────────────────────
    # Award points if package can accommodate all guests
    capacity_score = 0
    if package.capacity >= customer.guest_count:
        capacity_score = WEIGHTS["capacity"]
        score += capacity_score
    
    if debug:
        breakdown['capacity'] = {
            'guest_count': customer.guest_count,
            'package_capacity': package.capacity,
            'sufficient': package.capacity >= customer.guest_count,
            'points': capacity_score
        }

    # ─────────────────────────────────────────────────────────────────────
    # 4. Location Matching
    # ─────────────────────────────────────────────────────────────────────
    # Award bonus if customer and vendor are in same location
    location_score = 0
    location_match = False
    
    if (customer.location and package.location and
        customer.location.strip().lower() == package.location.strip().lower()):
        location_score = WEIGHTS["location"]
        score += location_score
        location_match = True
    
    if debug:
        breakdown['location'] = {
            'customer_location': customer.location,
            'package_location': package.location,
            'match': location_match,
            'points': location_score
        }

    # ─────────────────────────────────────────────────────────────────────
    # 5. Calculate Match Percentage
    # ─────────────────────────────────────────────────────────────────────
    match_percentage = round((score / TOTAL_SCORE) * 100, 2) if TOTAL_SCORE > 0 else 0

    result = {
        'total_score': score,
        'match_pct': match_percentage,
        'service_score': service_score,
        'budget_score': budget_score,
        'capacity_score': capacity_score,
        'location_score': location_score,
    }

    if debug:
        result['breakdown'] = breakdown

    return result


def recommend_packages(customer: CustomerRequirement, top_n: int = 3, debug: bool = False):
    """
    Return the Top N matching Approved vendor packages.
    
    Args:
        customer: CustomerRequirement instance to match
        top_n: Number of recommendations to return (default 3, max 10)
        debug: If True, log detailed scoring for each package
    
    Returns:
        List of dicts with keys: {
            'package': VendorPackage instance,
            'score': int (total score),
            'match_pct': float (percentage),
            'breakdown': dict (only if debug=True)
        }
    """
    try:
        # Get all Approved packages
        approved_packages = VendorPackage.objects.filter(status="Approved")

        recommendations = []

        for package in approved_packages:
            # Calculate score with optional debug info
            score_result = calculate_score(customer, package, debug=debug)

            recommendation = {
                "package": package,
                "score": score_result['total_score'],
                "match_pct": score_result['match_pct'],
            }
            
            # Include breakdown if debug mode
            if debug:
                recommendation['breakdown'] = score_result.get('breakdown')

            recommendations.append(recommendation)

            # Log if debug mode
            if debug:
                logger.info(
                    f"Package '{package.package_name}' - Score: {score_result['total_score']}, "
                    f"Match: {score_result['match_pct']}%"
                )

        # Sort by: score (desc), rating (desc), price (asc)
        recommendations.sort(
            key=lambda item: (
                item["score"],
                item["package"].rating or 0,
                -float(item["package"].price),
            ),
            reverse=True,
        )

        # Return top N
        result = recommendations[:top_n]

        # Log summary
        logger.info(
            f"Generated {len(result)} recommendations for customer {customer.id} "
            f"({customer.full_name})"
        )

        return result

    except Exception as e:
        logger.error(f"Error in recommend_packages for customer {customer.id}: {str(e)}", 
                    exc_info=True)
        raise


# ─────────────────────────────────────────────────────────────────────────
# Testing & Debugging Utilities
# ─────────────────────────────────────────────────────────────────────────

def test_matching_algorithm(customer_id: int, verbose: bool = True) -> None:
    """
    Test the matching algorithm for a specific customer.
    Prints detailed scoring breakdown for all Approved packages.
    
    Usage:
        from wedding.matching import test_matching_algorithm
        test_matching_algorithm(customer_id=101, verbose=True)
    
    Args:
        customer_id: CustomerRequirement ID to test
        verbose: Print detailed output
    """
    try:
        customer = CustomerRequirement.objects.get(id=customer_id)
    except CustomerRequirement.DoesNotExist:
        print(f"❌ Customer {customer_id} not found")
        return

    print("\n" + "="*80)
    print(f"MATCHING TEST FOR: {customer.full_name}")
    print("="*80)
    print(f"Wedding Date: {customer.wedding_date}")
    print(f"Location: {customer.location}")
    print(f"Guest Count: {customer.guest_count}")
    print(f"Budget: LKR {customer.budget:,}")
    print("\nRequested Services:")
    for svc in SERVICE_FIELDS:
        if getattr(customer, svc):
            print(f"  ✓ {svc.upper()}")
    print("\n" + "-"*80)

    # Get recommendations with debug info
    recommendations = recommend_packages(customer, top_n=10, debug=True)

    print(f"\nTOP MATCHES (out of {len(recommendations)} Approved packages):\n")

    for idx, rec in enumerate(recommendations, 1):
        pkg = rec['package']
        print(f"{idx}. {pkg.package_name}")
        print(f"   Vendor: {pkg.vendor_name} | Location: {pkg.location}")
        print(f"   Price: LKR {pkg.price:,} | Capacity: {pkg.capacity} guests")
        print(f"   ⭐ Rating: {pkg.rating}")
        print(f"   📊 Score: {rec['score']}/130 ({rec['match_pct']}% match)")

        if verbose and 'breakdown' in rec:
            bd = rec['breakdown']
            print(f"      Scoring Breakdown:")
            print(f"        • Services: {bd['services'].__len__()} matched = {sum(s['points'] for s in bd['services'].values() if s['offered'] and s['requested'])} pts")
            print(f"        • Budget: {'✓' if bd['budget']['within_budget'] else '✗'} {bd['budget']['points']} pts")
            print(f"        • Capacity: {'✓' if bd['capacity']['sufficient'] else '✗'} {bd['capacity']['points']} pts")
            print(f"        • Location: {'✓' if bd['location']['match'] else '✗'} {bd['location']['points']} pts")
        print()

    print("="*80)


def validate_weights() -> None:
    """
    Validate the weights configuration.
    Ensures all SERVICE_FIELDS have weights defined.
    
    Usage:
        from wedding.matching import validate_weights
        validate_weights()
    """
    print("\n📊 WEIGHT VALIDATION")
    print("="*60)
    
    missing = [s for s in SERVICE_FIELDS if s not in WEIGHTS]
    if missing:
        print(f"❌ Missing weights for: {', '.join(missing)}")
        return False

    extra = [w for w in WEIGHTS if w not in SERVICE_FIELDS and w not in ['budget', 'capacity', 'location']]
    if extra:
        print(f"⚠️  Extra weights defined: {', '.join(extra)}")

    print(f"✓ All {len(SERVICE_FIELDS)} services have weights")
    print(f"\nService Weights:")
    for svc in SERVICE_FIELDS:
        print(f"  {svc:15} = {WEIGHTS[svc]:3} pts")
    
    print(f"\nConstraint Weights:")
    for key in ['budget', 'capacity', 'location']:
        print(f"  {key:15} = {WEIGHTS[key]:3} pts")
    
    print(f"\nTotal Possible Score: {TOTAL_SCORE} pts")
    print(f"100% Match = {TOTAL_SCORE} pts")
    print("="*60 + "\n")

    return True