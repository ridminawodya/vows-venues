# wedding/weights.py
# Scoring weights for package matching algorithm

# Service weights (based on importance)
WEIGHTS = {
    # High-value services (core to wedding success)
    "venue": 25,        # Venue is critical - base for everything
    "catering": 20,     # Catering affects guest experience heavily
    
    # Medium-value services (enhance experience)
    "photography": 15,  # Memories are important
    "decoration": 15,   # Aesthetics & ambiance
    
    # Medium services (supporting)
    "music": 10,        # Entertainment/atmosphere
    "makeup": 10,       # Bride/groom appearance
    
    # Lower-value services (complementary)
    "transport": 5,     # Nice to have
    "cake": 5,          # Nice to have
    "dress": 3,         # Niche service
    "jewellery": 3,     # Niche service
    "planner": 3,       # Organizational help
    "hall": 3,          # Venue-related
    
    # Budget & Capacity (constraints)
    "budget": 5,        # Must fit within budget
    "capacity": 3,      # Must accommodate guests
    "location": 5,      # Geography matters
}

# Total possible score (max match percentage calculation)
TOTAL_SCORE = sum(WEIGHTS.values())

# Example output:
# TOTAL_SCORE = 130 (so if package scores 130, it's 100% match)
# 
# Breakdown:
# - Venues + Catering: 45 (base services)
# - Photography + Decoration: 30 (experience)
# - Music + Makeup: 20 (ambiance)
# - Transport + Cake: 10 (complementary)
# - Niche services (dress, jewels, planner, hall): 12
# - Budget + Capacity + Location: 13
# ─────────────────────────────────────────────
# Total: 130 points