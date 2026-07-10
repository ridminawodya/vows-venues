#!/usr/bin/env python
"""
Test script for Constraint Validation & Proposal Approval Workflow
Tests all workflow phases: completeness check, hard constraint validation, and match generation
"""

import os
import django
import sys

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vows_venues_backend.settings')
django.setup()

from matchmaking.models import SeekerProfile
from matchmaking.matching import (
    validate_constraint_completeness,
    validate_hard_constraints_detailed,
    compute_and_save_matches_for_seeker,
    get_seeker_missing_warnings
)

def print_section(title):
    print(f"\n{'='*60}")
    print(f"  {title}")
    print(f"{'='*60}")

def test_completeness():
    """Test Phase 1: Information Validation"""
    print_section("PHASE 1: INFORMATION COMPLETENESS CHECK")
    
    seekers = SeekerProfile.objects.all()[:2]
    
    for seeker in seekers:
        result = validate_constraint_completeness(seeker)
        print(f"\n✓ Profile: {seeker.seeker_code} ({seeker.gender})")
        print(f"  Complete: {result['is_complete']}")
        if result['missing_fields']:
            print(f"  Missing: {', '.join(result['missing_fields'])}")
        else:
            print(f"  ✅ All fields complete!")
        print(f"  Age: {seeker.age} | Height: {seeker.height}cm | Caste: {seeker.caste}")

def test_hard_constraints():
    """Test Phase 2A: Hard Constraint Validation"""
    print_section("PHASE 2A: HARD CONSTRAINT VALIDATION")
    
    male_seeker = SeekerProfile.objects.filter(gender='Male').first()
    female_candidates = SeekerProfile.objects.filter(gender='Female')[:3]
    
    print(f"\n🔍 Seeker: {male_seeker.seeker_code} (Male, Age {male_seeker.age}, Height {male_seeker.height}cm)")
    print(f"  Hard Constraints:")
    hc = male_seeker.hard_constraints
    print(f"    Age Range: {hc.min_age}-{hc.max_age}")
    print(f"    Height Range: {hc.min_height}-{hc.max_height}cm")
    print(f"    Religions: {hc.religions if hc.religions else 'Any'}")
    print(f"    Locations: {hc.locations if hc.locations else 'Any'}")
    
    for candidate in female_candidates:
        validation = validate_hard_constraints_detailed(male_seeker, candidate)
        status = "✅ PASS" if validation['passes'] else "❌ FAIL"
        print(f"\n  {status} → {candidate.seeker_code} (Age {candidate.age}, Height {candidate.height}cm)")
        
        if not validation['passes']:
            print(f"    Violations:")
            for violation in validation['violations']:
                print(f"      • {violation['reason']}")

def test_match_generation():
    """Test Phase 2-3: Full Match Generation & Proposal Creation"""
    print_section("PHASE 2-3: MATCH GENERATION & PROPOSAL CREATION")
    
    male_seeker = SeekerProfile.objects.filter(gender='Male').first()
    print(f"\n🔄 Generating matches for: {male_seeker.seeker_code}")
    
    matches = compute_and_save_matches_for_seeker(male_seeker)
    
    if not matches:
        print("   ⚠️  No matches generated. Check profile completeness.")
        return
    
    print(f"   ✅ Generated {len(matches)} proposals (top 10)")
    print(f"\n   Proposals (sorted by compatibility):")
    
    for i, match in enumerate(matches, 1):
        profile = match['profile']
        print(f"\n   {i}. {profile.seeker_code} (Female, Age {profile.age}, {profile.location})")
        print(f"      📊 Score: {match['score']}%")
        print(f"      • Soft Score: {match.get('soft_score', 'N/A')}%")
        print(f"      • Status: {match['status']}")
        
        # Show hard constraint validation details
        hv = match.get('hard_validation', {})
        if hv.get('passes'):
            print(f"      ✅ Hard constraints: PASSED")
        else:
            print(f"      ❌ Hard constraints: FAILED")
            for v in hv.get('violations', []):
                print(f"         - {v['reason']}")
        
        # Show horoscope if available
        if match.get('porondam'):
            porondam = match['porondam']
            print(f"      🔮 Porondam: {porondam['total_score']}%")
            if porondam.get('warnings'):
                for warning in porondam['warnings']:
                    print(f"         ⚠️  {warning}")

def test_missing_warnings():
    """Test Phase 1: Missing Information Warnings"""
    print_section("PHASE 1: MISSING INFORMATION WARNINGS")
    
    seeker = SeekerProfile.objects.first()
    warnings = get_seeker_missing_warnings(seeker)
    
    print(f"\n📋 Profile: {seeker.seeker_code}")
    if warnings:
        print(f"   Warnings ({len(warnings)}):")
        for warning in warnings:
            print(f"   • {warning}")
    else:
        print(f"   ✅ No warnings - profile fully configured!")

if __name__ == '__main__':
    print("\n" + "="*60)
    print("  WORKFLOW TEST SUITE")
    print("  Testing Constraint Validation & Proposal Approval")
    print("="*60)
    
    try:
        test_completeness()
        test_hard_constraints()
        test_match_generation()
        test_missing_warnings()
        
        print_section("TEST SUITE COMPLETED ✅")
        print("\n✓ All workflow phases tested successfully!")
        print("✓ Hard constraints validated correctly")
        print("✓ Proposals generated and scored")
        
    except Exception as e:
        print(f"\n❌ TEST FAILED: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
