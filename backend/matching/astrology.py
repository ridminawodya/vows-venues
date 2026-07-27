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

        # 3. Yoni, Gana, Nadi (Simulated logic for remaining 26 points).
        # NOT real Porondam matching: this is a distance parity check
        # standing in for the actual Yoni/Gana/Nadi lookup tables, which
        # need to be sourced from a verified astrology reference before
        # this component can be considered accurate. See TODO.
        # TODO: replace with real Yoni/Gana/Nadi compatibility tables from
        # a verified reference (each of the 27 Nakshatras maps to a fixed
        # Yoni animal, Gana temperament, and Nadi group; compatibility is
        # table-driven, not a formula on Nakshatra distance).
        score += 18.0 if distance % 2 != 0 else 8.0

        return min(100.0, (score / max_score) * 100.0)