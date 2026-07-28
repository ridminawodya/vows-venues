# matching/astrology.py
import logging
logger = logging.getLogger(__name__)

try:
    import swisseph as swe
    SWISSEPH_AVAILABLE = True
except ImportError:
    SWISSEPH_AVAILABLE = False
    logger.warning("pyswisseph not installed. Astrological calculations will return neutral fallbacks.")

class AdvancedHoroscopeEngine:
    NAKSHATRAS = [
        "Aswini", "Bharani", "Kethi", "Rehena", "Muwasirasa", "Ada",
        "Punawasa", "Pusa", "Aslisa", "Ma", "Puwapal", "Utrapal",
        "Hatha", "Sitha", "Sa", "Wisa", "Anura", "Deta",
        "Mula", "Puwasala", "Utrasala", "Suwana", "Denata", "Siyawasa",
        "Puwaputupa", "Utraputupa", "Rewathi"
    ]

    def __init__(self):
        if SWISSEPH_AVAILABLE:
            # swe.set_ephe_path('/usr/share/ephe') # Uncomment if using local ephemeris files
            pass

    def calculate_nakshatra(self, dt, lat, lon):
        if not SWISSEPH_AVAILABLE or not dt:
            return None, None
        
        try:
            year, month, day, hour = dt.year, dt.month, dt.day, dt.hour + dt.minute / 60.0
            utc_hour = hour - 5.5 # Assuming SLST (UTC+5:30)
            julian_day = swe.julday(year, month, day, utc_hour)

            moon_pos, _ = swe.calc_ut(julian_day, 1) # 1 = Moon
            moon_longitude = moon_pos[0]

            swe.set_sid_mode(swe.SIDM_LAHIRI)
            ayanamsa = swe.get_ayanamsa_ut(julian_day)
            sidereal_longitude = (moon_longitude - ayanamsa) % 360
            
            nak_index = int(sidereal_longitude / (360 / 27.0))
            return self.NAKSHATRAS[nak_index], nak_index
        except Exception as e:
            logger.error(f"Swiss Ephemeris error: {e}")
            return None, None

    # Yoni (animal symbol) per Nakshatra, in standard Nakshatra order
    # (index 0 = Aswini ... 26 = Rewathi). Cross-checked identical across
    # two independent sources (astrogiva.com Guna Milan table and
    # astrosight.ai Master Yoni Lookup Table) for all 27 entries.
    YONI = [
        "Horse", "Elephant", "Goat", "Serpent", "Serpent", "Dog",
        "Cat", "Goat", "Cat", "Rat", "Rat", "Cow",
        "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer",
        "Dog", "Monkey", "Mongoose", "Monkey", "Lion", "Horse",
        "Lion", "Cow", "Elephant"
    ]

    # Yoni compatibility scoring, standard Ashtakoot Yoni Koota (max 4 pts):
    # same animal = 4, sworn-enemy pair = 0, everything else = 2 (neutral).
    # The "friendly" 3-point tier is the one place sources genuinely
    # disagree (jagannathhora.com and astrosight.ai list different friend
    # pairs), so it's deliberately left out here rather than guessed --
    # only the enemy pairs that both sources agree on are applied.
    _YONI_ENEMIES = {
        frozenset(["Horse", "Buffalo"]), frozenset(["Elephant", "Lion"]),
        frozenset(["Goat", "Monkey"]), frozenset(["Serpent", "Mongoose"]),
        frozenset(["Dog", "Deer"]), frozenset(["Cat", "Rat"]),
        frozenset(["Cow", "Tiger"]),
    }

    # Gana (temperament) per Nakshatra: Deva, Manushya, Rakshasa. Cross-
    # checked identical across astrogiva.com and jagannathhora.com
    # (Gana Koot guide) for all 27 entries.
    GANA = [
        "Deva", "Manushya", "Rakshasa", "Manushya", "Deva", "Manushya",
        "Deva", "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya",
        "Deva", "Rakshasa", "Deva", "Rakshasa", "Deva", "Rakshasa",
        "Rakshasa", "Manushya", "Manushya", "Deva", "Rakshasa", "Rakshasa",
        "Manushya", "Manushya", "Deva"
    ]
    # Standard Gana Koota scoring matrix (max 6 pts), confirmed on
    # jagannathhora.com's Gana Koot guide: same Gana = 6, Deva-Manushya =
    # 5, Manushya-Rakshasa = 1, Deva-Rakshasa = 0 (worst pairing).
    _GANA_SCORE = {
        frozenset(["Deva"]): 6, frozenset(["Manushya"]): 6, frozenset(["Rakshasa"]): 6,
        frozenset(["Deva", "Manushya"]): 5,
        frozenset(["Manushya", "Rakshasa"]): 1,
        frozenset(["Deva", "Rakshasa"]): 0,
    }

    # Nadi (biological/humor grouping) per Nakshatra: Aadi (Vata), Madhya
    # (Pitta), Antya (Kapha). Cross-checked identical across astrogiva.com
    # and jagannathhora.com's Nadi Dosha guide for all 27 entries.
    NADI = [
        "Aadi", "Madhya", "Antya", "Antya", "Madhya", "Aadi",
        "Aadi", "Madhya", "Antya", "Antya", "Madhya", "Aadi",
        "Aadi", "Madhya", "Antya", "Antya", "Madhya", "Aadi",
        "Aadi", "Madhya", "Antya", "Antya", "Madhya", "Aadi",
        "Aadi", "Madhya", "Antya"
    ]

    def _yoni_score(self, idx_a, idx_b):
        """Points out of 4 (Yoni Koota)."""
        animal_a, animal_b = self.YONI[idx_a], self.YONI[idx_b]
        if animal_a == animal_b:
            return 4.0
        if frozenset([animal_a, animal_b]) in self._YONI_ENEMIES:
            return 0.0
        return 2.0  # neutral — the friend/enemy middle tier isn't reliably sourced

    def _gana_score(self, idx_a, idx_b):
        """Points out of 6 (Gana Koota)."""
        key = frozenset([self.GANA[idx_a], self.GANA[idx_b]])
        return float(self._GANA_SCORE.get(key, 3))

    def _nadi_score(self, idx_a, idx_b):
        """Points out of 8 (Nadi Koota). Same Nadi is Nadi Dosha (incompatible)."""
        return 0.0 if self.NADI[idx_a] == self.NADI[idx_b] else 8.0

    def calculate_porondam_score(self, male_nak_idx, female_nak_idx):
        if male_nak_idx is None or female_nak_idx is None:
            return 50.0

        score = 0.0
        max_score = 36.0

        # 1. Dina Porondam
        distance = (male_nak_idx - female_nak_idx) % 27
        if distance % 9 in [2, 4, 6, 8, 0]: score += 3
        elif distance % 9 == 3: score += 1.5

        # 2. Rasi Porondam
        male_rasi = int(male_nak_idx / 2.25)
        female_rasi = int(female_nak_idx / 2.25)
        rasi_distance = (male_rasi - female_rasi) % 12
        if rasi_distance in [1, 7, 9, 10, 11, 0]: score += 7

        # 3. Yoni Porondam (out of 4)
        score += self._yoni_score(male_nak_idx, female_nak_idx)

        # 4. Gana Porondam (out of 6)
        score += self._gana_score(male_nak_idx, female_nak_idx)

        # 5. Nadi Porondam (out of 8)
        score += self._nadi_score(male_nak_idx, female_nak_idx)

        return min(100.0, (score / max_score) * 100.0)