# Constraint Validation & Proposal Workflow

This document explains the matching workflow implemented in `matchmaking/matching.py` following the proposal management and constraint validation flowchart.

## Workflow Overview

The matching process follows these explicit phases:

### Phase 1: Requirements & Information Validation
**Function:** `validate_constraint_completeness(seeker: SeekerProfile) -> dict`

Checks if the seeker profile has all required information:
- Basic profile fields: `height`, `caste`, `religion`, `location`
- Hard constraints: `min_age`, `max_age`
- Configuration: At least one constraints model exists

**Output:**
```json
{
  "is_complete": true,
  "missing_fields": []
}
```

**Workflow Step:** 
- If `is_complete = False` → **Request Information** feedback loop
- Frontend should prompt user to fill missing fields
- After user provides info → Re-validate and proceed

---

### Phase 2: Proposal Generation & Constraint Validation

**Function:** `compute_and_save_matches_for_seeker(seeker: SeekerProfile) -> list`

**Steps:**

1. **Check Completeness** (Phase 1 repeated)
   - If incomplete, return empty results
   - Frontend triggers "Missing Info" prompt

2. **Load Candidates**
   - Find profiles of opposite gender
   - Exclude self and inactive profiles

3. **For Each Candidate:**

   a. **Evaluate Hard Constraints** (Detailed validation)
   - Call: `validate_hard_constraints_detailed(seeker, candidate) -> dict`
   - Checks:
     - Gender match (opposite required)
     - Age range (both directions)
     - Height range (both directions)
     - Religion/Caste/Location hard filters (if specified)
   - **Outcome:**
     - ✅ **PASS** → Continue to soft constraints
     - ❌ **FAIL** → **Proposal marked as FAILED**, skip candidate
     
   b. **Evaluate Soft Constraints** (If hard passes)
   - Call: `evaluate_soft_score(seeker, candidate) -> float`
   - Scoring: `(earned_weight / total_weight) * 100`
   - Weighted preferences: religion, caste, location, education, profession, height
   - Range: 0-100%
   
   c. **Evaluate Horoscope Compatibility** (If both enabled)
   - Call: `calculate_porondam_score(horo_a, horo_b) -> dict`
   - Traditional 10-Porondam scoring
   - Flags: Rajju Dosha, Vedha Dosha warnings
   - Range: 0-100%

4. **Merge Scores** (Generate Proposal)
   - If horoscope enabled:
     - **Final Score = 0.6 × Soft Score + 0.4 × Porondam Score**
   - If horoscope disabled:
     - **Final Score = Soft Score**

5. **Save Proposal**
   - Create/Update `MatchResult` record
   - Mark status: `Pending` (awaiting user review)

6. **Return Top 10 Proposals**
   - Sorted by compatibility score (highest first)
   - Each proposal includes:
     - Candidate profile details
     - Final score
     - Soft score breakdown
     - Porondam details (if applicable)
     - Hard validation details
     - Proposal status

---

### Phase 3: User Review & Acceptance

**Endpoint:** `POST /profiles/{id}/match-status/`

User can:
- ✅ **Accept** → Stored as proposal accepted
- ❌ **Reject** → Proposal declined
- ⏳ **Pending** → Default, awaiting decision

---

## Key Constraint Types

### Hard Constraints (Strict Filters)
- **Action on Failure:** Proposal rejected, candidate excluded
- **Supported Fields:**
  - `min_age`, `max_age`
  - `min_height`, `max_height`
  - `religions` (list)
  - `castes` (list)
  - `locations` (list)
- **Bidirectional:** Both seeker and candidate constraints checked

### Soft Constraints (Weighted Preferences)
- **Action on Failure:** Score reduced, but candidate still included
- **Supported Fields:**
  - `preferred_religions` (weight: `religion_weight`)
  - `preferred_castes` (weight: `caste_weight`)
  - `preferred_locations` (weight: `location_weight`)
  - `preferred_educations` (weight: `education_weight`)
  - `preferred_professions` (weight: `profession_weight`)
  - `preferred_min_height`, `preferred_max_height` (weight: `height_weight`)
- **Weight Range:** 1-5 (higher = more important)

### Horoscope Constraints (Optional)
- **Only evaluated if both profiles have horoscope data AND enabled**
- **Porondam Score:** Traditional 10-point system
- **Dosha Warnings:** Rajju, Vedha (warnings issued, not rejections)
- **Impact:** 40% of final score (if enabled)

---

## API Endpoints

### 1. Check Profile Completeness
```
GET /profiles/{id}/check_completeness/
```
Response:
```json
{
  "is_complete": true,
  "missing_fields": []
}
```

### 2. Get Constraint Warnings
```
GET /profiles/{id}/warnings/
```
Response:
```json
{
  "warnings": [
    "Your height is not specified...",
    "You have not set up your Hard Constraints criteria..."
  ]
}
```

### 3. Get Match Suggestions (Proposals)
```
GET /profiles/{id}/suggestions/
```
Response (array of proposals):
```json
[
  {
    "id": "uuid",
    "seeker_code": "SEEKER-ABC123",
    "score": 85.5,
    "soft_score": 82.3,
    "match_id": "uuid",
    "status": "Pending",
    "proposal_status": "approved",
    "hard_validation": {
      "passes": true,
      "violations": []
    },
    "porondam": {
      "total_score": 89.2,
      "warnings": []
    }
  }
]
```

### 4. Update Match Status
```
POST /profiles/{id}/match-status/
```
Request:
```json
{
  "match_id": "uuid",
  "status": "Accepted"
}
```

---

## Constraint Validation Output

### Hard Constraint Validation Result
```python
{
    'passes': bool,
    'violations': [
        {
            'constraint': 'age',
            'reason': 'SEEKER-XYZ is 28, below minimum 30',
            'severity': 'hard'
        }
    ],
    'failure_reason': str (if passes=False)
}
```

### Profile Completeness Check
```python
{
    'is_complete': bool,
    'missing_fields': [
        'height',
        'caste',
        'hard_constraint_age_range'
    ]
}
```

---

## User Journey

1. **User submits profile** with constraints
   ↓
2. **System checks completeness**
   - Missing info? → Request Information (prompt user)
   - Complete? → Proceed
   ↓
3. **System validates hard constraints** for each candidate
   - Hard constraint fails? → Skip candidate (proposal failed)
   - Hard constraint passes? → Proceed to soft scoring
   ↓
4. **System evaluates soft constraints & horoscope**
   - Generate compatibility score
   ↓
5. **System saves proposal** to MatchResult
   - Status: Pending
   ↓
6. **User reviews proposals** (top 10 candidates)
   - View details (scores, matches, reasons)
   ↓
7. **User accepts/rejects** proposals
   - Status updated: Accepted/Rejected
   ↓
8. **Parties can view** accepted proposals
   - Both seekers see match details

---

## Examples

### Example 1: Hard Constraint Failure
```
Seeker A (Male, 35 years, 180cm) looking for:
  - Hard: Women aged 26-32, 155-170cm

Candidate B (Female, 33 years, 168cm)

Result:
  - Hard constraint fails (age 33 > max 32)
  - Proposal marked FAILED
  - Candidate excluded from results
```

### Example 2: Soft Constraint Impact
```
Seeker C (Female, 28 years, Hindu) prefers:
  - Soft: Hindu religion (weight: 5)
  - Soft: Engineer profession (weight: 4)

Candidate D (Male, 30 years, Muslim, Engineer)

Result:
  - Hard constraints pass (age, height OK)
  - Soft scores:
    - Religion mismatch: -5 points
    - Profession match: +4 points
  - Soft score: 75/100
  - Proposal included in results
```

### Example 3: Horoscope Bonus
```
Seeker E & Candidate F both have horoscope data enabled

Soft score: 78%
Porondam score: 92%

Final score = 0.6 × 78 + 0.4 × 92 = 83.2%

Proposal includes: Porondam breakdown, dosha warnings
```
