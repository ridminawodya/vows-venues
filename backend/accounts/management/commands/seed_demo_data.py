"""
Idempotent demo-data seeder for the whole Vows & Venues system.

Builds a handful of coherent, end-to-end "stories" so the app looks alive
when clicked through, instead of a pile of random disconnected rows:

  1. Three male + three female matchmaking seekers, each with a claimed
     matchmaking.PersonalInfo + PartnerPreference, promoted to a
     profiles.Profile (via the real promote_personal_info_to_profile
     helper), plus a Horoscope and a couple of extra HardConstraint /
     SoftPreference rows. One pair is a full mutual match (MatchInterest
     both ways, MatchResult, paid photo unlock, a messaging.Conversation
     with messages). A second pair shows a pending interest. A third pair
     shows an accepted-but-not-yet-mutual interest.
  2. One wedding-only couple: two accounts.User (role='seeker',
     service_mode='wedding_only'), a confirmed wedding.CoupleProfile,
     its mirrored wedding_services.Couple (same get_or_create the real
     ConfirmCoupleView uses), a linked FamilyMember for a third
     role='family' user, an unlocked ServiceUnlock tied to a
     WeddingServiceRequest, and a couple of ChatRequests with a vendor.
  3. Two vendor/agent accounts (vendors.ServiceAgent), each with 2-3
     ServicePackages across pending/approved/rejected states,
     Availability slots, a PortfolioImage, a few Reviews, and a
     Notification or two.
  4. A handful of venues.Venue rows.
  5. payments.Payment rows tied to the photo unlocks and the proposal
     below, in varied statuses.
  6. A proposals.Proposal + ProposalItems connecting the wedding couple
     to both vendors' packages.
  7. messaging.Conversation + Message threads (matched seekers, and the
     wedding couple with their photographer).
  8. notifications_app.Notification rows for several of the users above.

Safe to run repeatedly: every row is created via get_or_create /
update_or_create keyed on a natural or deterministic unique field. Never
deletes or truncates anything.
"""
import datetime
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from matchmaking.models import PersonalInfo as MMPersonalInfo, PartnerPreference as MMPartnerPreference
from profiles.models import (
    Profile, Horoscope, HardConstraint, SoftPreference, MatchInterest, MatchResult,
)
from profiles.promotion import promote_personal_info_to_profile
from vendors.models import ServiceAgent, ServicePackage, Availability, PortfolioImage, Review, Notification as VendorNotification
from venues.models import Venue
from payments.models import Payment
from wedding.models import CoupleProfile
from wedding_services.models import (
    Couple as WSCouple, FamilyMember, ServiceUnlock, WeddingServiceRequest, ChatRequest, ServiceCategory,
)
from proposals.models import Proposal, ProposalItem
from messaging.models import Conversation, Message
from notifications_app.models import Notification

User = get_user_model()

DEMO_PASSWORD = "DemoPass123!"
TODAY = datetime.date.today()


def age_from_dob(dob):
    return TODAY.year - dob.year - ((TODAY.month, TODAY.day) < (dob.month, dob.day))


def make_nic(dob, gender, seq):
    """Deterministic, unique, realistic-looking old-style Sri Lankan NIC."""
    yy = dob.strftime('%y')
    doy = dob.timetuple().tm_yday
    if gender == 'F':
        doy += 500
    return f"{yy}{doy:03d}{seq:03d}V"


def get_or_create_user(email, **fields):
    """
    Like get_or_create, but routes through User.objects.create_user so the
    password is actually hashed (plain get_or_create would call
    User(**kwargs).save() and bypass set_password entirely).
    """
    user = User.objects.filter(email=email).first()
    if user:
        return user, False
    password = fields.pop('password', DEMO_PASSWORD)
    user = User.objects.create_user(email=email, password=password, **fields)
    return user, True


def ensure_conversation(user_a, user_b):
    """Mirrors profiles/views.py::_ensure_conversation."""
    existing = Conversation.objects.filter(participants=user_a).filter(participants=user_b).first()
    if existing:
        return existing, False
    convo = Conversation.objects.create()
    convo.participants.add(user_a, user_b)
    return convo, True


class Command(BaseCommand):
    help = "Populate realistic, interconnected demo data across the whole system (idempotent, additive-only)."

    def handle(self, *args, **options):
        with transaction.atomic():
            seekers = self.seed_matchmaking_seekers()
            self.seed_matches_and_messaging(seekers)

            agents = self.seed_vendors()
            self.seed_venues()

            couple_profile, family_user = self.seed_wedding_couple(agents)
            self.seed_proposal_and_payments(couple_profile, agents)
            self.seed_notifications(seekers, couple_profile, family_user, agents)

        self.print_counts()

    # ------------------------------------------------------------------
    # 1. Matchmaking seekers
    # ------------------------------------------------------------------
    def seed_matchmaking_seekers(self):
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding matchmaking seekers..."))

        SEEKERS = [
            # (idx, email, first, last, gender, dob, district, province, religion, caste, occupation, company, income, quals, hobbies)
            (1, "demo_seeker_chamara@example.com", "Chamara", "Perera", "M",
             datetime.date(1992, 5, 14), "Colombo", "Western", "Buddhist", "Govigama",
             "Software Engineer", "Virtusa", 250000, ["BSc Computer Science"], ["cricket", "photography"]),
            (2, "demo_seeker_nuwan@example.com", "Nuwan", "Fernando", "M",
             datetime.date(1990, 2, 20), "Gampaha", "Western", "Catholic", "Karava",
             "Civil Engineer", "Access Engineering", 220000, ["BSc Engineering"], ["travel", "music"]),
            (3, "demo_seeker_dinesh@example.com", "Dinesh", "Rajapaksa", "M",
             datetime.date(1988, 11, 2), "Kandy", "Central", "Buddhist", "Govigama",
             "Doctor", "Kandy General Hospital", 320000, ["MBBS"], ["reading", "chess"]),
            (4, "demo_seeker_sanduni@example.com", "Sanduni", "Wickramasinghe", "F",
             datetime.date(1995, 7, 9), "Colombo", "Western", "Buddhist", "Govigama",
             "Marketing Executive", "Dialog Axiata", 180000, ["BBA Marketing"], ["dancing", "cooking"]),
            (5, "demo_seeker_ishara@example.com", "Ishara", "Jayasuriya", "F",
             datetime.date(1994, 3, 15), "Galle", "Southern", "Christian", "Govigama",
             "Teacher", "St. Aloysius College", 150000, ["BEd"], ["singing", "gardening"]),
            (6, "demo_seeker_nimesha@example.com", "Nimesha", "Silva", "F",
             datetime.date(1996, 9, 25), "Kurunegala", "North Western", "Buddhist", "Govigama",
             "Accountant", "KPMG Sri Lanka", 170000, ["ACCA"], ["yoga", "painting"]),
        ]

        seekers = {}
        for idx, email, first, last, gender, dob, district, province, religion, caste, occ, company, income, quals, hobbies in SEEKERS:
            user, created = get_or_create_user(
                email, first_name=first, last_name=last, phone=f"077{1000000 + idx}",
                role='seeker', service_mode='matchmaking', date_of_birth=dob,
            )
            bride_or_groom = 'G' if gender == 'M' else 'B'

            personal_info, _ = MMPersonalInfo.objects.update_or_create(
                nic=make_nic(dob, gender, idx),
                defaults=dict(
                    user=user, email=email, preferred_name=first, gender=gender,
                    bride_or_groom=bride_or_groom, date_of_birth=dob, age=age_from_dob(dob),
                    whatsapp=user.phone, address=f"No. {10 + idx}, Main Street, {district}",
                    province=province, district=district, city=district,
                    height=175 if gender == 'M' else 162, weight=70 if gender == 'M' else 55,
                    body_type="Average", skin_tone="Fair",
                    highest_qualifications=quals, occupation=occ, company=company,
                    monthly_income=Decimal(income), religion=religion, caste=caste,
                    horoscope_available=True, birth_time="06:30 AM", birth_place=district,
                    smoking="No", drinking="No", food_preference="Non-Vegetarian",
                    hobbies=hobbies, languages=["Sinhala", "English"], personality="Friendly and family-oriented",
                    fathers_occupation="Retired", mothers_occupation="Homemaker",
                    family_type="Nuclear", family_background="Moderate", number_of_siblings=1,
                    family_income=Decimal(income) * 2, completion_percentage=100,
                )
            )

            # Partner preferences must exist BEFORE promotion, so
            # promote_personal_info_to_profile can carry them over into
            # profiles.HardConstraint automatically.
            opposite_religion = [religion]
            pref, _ = MMPartnerPreference.objects.update_or_create(
                personal_info=personal_info,
                defaults=dict(
                    min_age=max(18, age_from_dob(dob) - 5), max_age=age_from_dob(dob) + 5,
                    min_height=150, max_height=190,
                    min_income=Decimal("50000"), max_income=Decimal("1000000"),
                    preferred_religions=opposite_religion, preferred_castes=[caste],
                    preferred_provinces=[province], preferred_districts=[district],
                    preferred_educations=[], preferred_occupations=[],
                    preferred_family_backgrounds=["Moderate"],
                    smoking_acceptable=["No"], drinking_acceptable=["No", "Occasional"],
                    accepts_children="Doesn't Matter", horoscope_required=False,
                )
            )

            profile = promote_personal_info_to_profile(user, personal_info)
            profile.bio = f"{first} is a {occ.lower()} from {district} looking for a life partner."
            profile.is_verified = True
            profile.save(update_fields=['bio', 'is_verified'])

            Horoscope.objects.update_or_create(
                profile=profile,
                defaults=dict(
                    matching_enabled=(idx in (1, 4)),
                    parsed_data={"nakatha": "Rohini", "planet": "Moon"},
                    status='matched' if idx in (1, 4) else 'pending',
                    uploaded_at=timezone.now(),
                )
            )

            # Extra hand-authored constraints/preferences beyond what the
            # promotion helper already derived from partner preferences.
            HardConstraint.objects.update_or_create(
                profile=profile, field_name='education_min',
                defaults=dict(operator='gte', value={'level': 'Bachelors'}, constraint_type='preferred', weight=Decimal("0.60")),
            )
            SoftPreference.objects.update_or_create(
                profile=profile, attribute='personality_compatibility',
                defaults=dict(weight=Decimal("0.70"), target_value={"trait": "extroverted"}),
            )
            SoftPreference.objects.update_or_create(
                profile=profile, attribute='lifestyle',
                defaults=dict(weight=Decimal("0.50"), target_value={"smoking": "No", "drinking": "No"}),
            )

            seekers[idx] = {'user': user, 'personal_info': personal_info, 'profile': profile}
            self.stdout.write(f"  seeker #{idx}: {email} ({'new' if created else 'existing'})")

        return seekers

    # ------------------------------------------------------------------
    # Match interests / results / conversation for the seekers above
    # ------------------------------------------------------------------
    def seed_matches_and_messaging(self, seekers):
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding match interests, results & messages..."))

        m1, f1 = seekers[1]['profile'], seekers[4]['profile']   # full mutual match
        m2, f2 = seekers[2]['profile'], seekers[5]['profile']   # pending, one-directional
        m3, f3 = seekers[3]['profile'], seekers[6]['profile']   # accepted, not yet mutual

        # --- Mutual match: m1 <-> f1 ---
        interest_a, created_a = MatchInterest.objects.get_or_create(
            initiator=m1, target=f1, defaults={'status': 'accepted', 'responded_at': timezone.now()}
        )
        interest_b, created_b = MatchInterest.objects.get_or_create(
            initiator=f1, target=m1, defaults={'status': 'accepted', 'responded_at': timezone.now()}
        )
        for created, interest, payer_user, ref in (
            (created_a, interest_a, seekers[1]['user'], 'demo-photo-unlock-m1-f1'),
            (created_b, interest_b, seekers[4]['user'], 'demo-photo-unlock-f1-m1'),
        ):
            if not interest.photo_unlocked:
                payment, _ = Payment.objects.get_or_create(
                    gateway_ref=ref,
                    defaults=dict(user=payer_user, purpose='photo_unlock', amount_lkr=Decimal("500"), status='completed'),
                )
                interest.photo_unlocked = True
                interest.photo_payment = payment
                interest.save(update_fields=['photo_unlocked', 'photo_payment'])

        MatchResult.objects.update_or_create(
            profile_a=m1, profile_b=f1,
            defaults=dict(
                hard_constraints_passed=3, hard_constraints_total=3,
                soft_preference_score=Decimal("82.50"), horoscope_status='matched',
                horoscope_score=Decimal("78.00"), overall_score=Decimal("88.25"),
            )
        )
        MatchResult.objects.update_or_create(
            profile_a=f1, profile_b=m1,
            defaults=dict(
                hard_constraints_passed=3, hard_constraints_total=3,
                soft_preference_score=Decimal("82.50"), horoscope_status='matched',
                horoscope_score=Decimal("78.00"), overall_score=Decimal("88.25"),
            )
        )

        convo, convo_created = ensure_conversation(seekers[1]['user'], seekers[4]['user'])
        if not convo.messages.exists():
            msgs = [
                (seekers[1]['user'], "Hi Sanduni, lovely to match with you! How are you doing?"),
                (seekers[4]['user'], "Hi Chamara! I'm doing well, thank you. Nice to match with you too :)"),
                (seekers[1]['user'], "Would you be free for a call this weekend to get to know each other?"),
                (seekers[4]['user'], "Sure, Saturday afternoon works for me."),
            ]
            last_msg = None
            for sender, content in msgs:
                last_msg = Message.objects.create(conversation=convo, sender=sender, content=content)
            convo.last_message_at = last_msg.created_at
            convo.save(update_fields=['last_message_at'])

        # --- Pending, one-directional: m2 -> f2 ---
        MatchInterest.objects.get_or_create(initiator=m2, target=f2, defaults={'status': 'pending'})

        # --- Accepted, not yet mutual: m3 -> f3 (f3 hasn't reciprocated) ---
        MatchInterest.objects.get_or_create(
            initiator=m3, target=f3, defaults={'status': 'accepted', 'responded_at': timezone.now()}
        )

        self.stdout.write("  mutual match (Chamara <-> Sanduni), pending interest (Nuwan -> Ishara), "
                           "accepted-not-mutual (Dinesh -> Nimesha)")

    # ------------------------------------------------------------------
    # 2. Vendors
    # ------------------------------------------------------------------
    def seed_vendors(self):
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding vendors..."))

        AGENTS = [
            dict(idx=1, email="demo_vendor_photo@example.com", name="Colombo Capture Studios",
                 category="Photography", contact="0711234501",
                 description="Award-winning wedding photography & cinematography studio based in Colombo.",
                 packages=[
                     ("Classic Photography Package", "Photography", Decimal("125000"), "approved", ""),
                     ("Premium Cinematic Package", "Photography", Decimal("285000"), "pending", ""),
                     ("Pre-Shoot Special", "Photography", Decimal("65000"), "approved", ""),
                 ]),
            dict(idx=2, email="demo_vendor_catering@example.com", name="Ceylon Feast Caterers",
                 category="Catering", contact="0711234502",
                 description="Full-service Sri Lankan & international wedding catering for up to 1000 guests.",
                 packages=[
                     ("Silver Buffet Package", "Catering", Decimal("3500"), "approved", ""),
                     ("Gold Buffet Deluxe", "Catering", Decimal("5500"), "approved", ""),
                     ("Basic Lunch Packets", "Catering", Decimal("1200"), "rejected",
                      "Pricing below platform minimum for listed inclusions."),
                 ]),
        ]

        agents = {}
        for spec in AGENTS:
            user, created = get_or_create_user(
                spec['email'], first_name=spec['name'].split()[0], last_name="Vendor",
                phone=spec['contact'], role='agent',
            )
            agent, _ = ServiceAgent.objects.update_or_create(
                user=user,
                defaults=dict(
                    name=spec['name'], business_id=f"VNV-{spec['idx']:04d}", category=spec['category'],
                    contact=spec['contact'], description=spec['description'], status='active', verified=True,
                    bank_name="Commercial Bank", account_name=spec['name'],
                    account_number=f"80012345{spec['idx']}", branch_name="Colombo 03",
                )
            )

            for name, category, price, status, rejection_reason in spec['packages']:
                ServicePackage.objects.update_or_create(
                    agent=agent, name=name,
                    defaults=dict(
                        category=category, category_details=f"{category} services for weddings",
                        price=price, description=f"{name} offered by {spec['name']}.",
                        inclusions="Consultation, on-site service, digital delivery",
                        delivery_time="2-4 weeks", status=status, rejection_reason=rejection_reason,
                    )
                )

            for i, (blocked, reason) in enumerate([(True, "Booked for another wedding"), (False, "")]):
                Availability.objects.get_or_create(
                    agent=agent, date=TODAY + datetime.timedelta(days=30 * spec['idx'] + i * 10),
                    defaults=dict(is_blocked=blocked, booking_reason=reason, cancel_reason=""),
                )

            for i in range(2):
                PortfolioImage.objects.get_or_create(
                    agent=agent, image_url=f"https://picsum.photos/seed/vnv-agent{spec['idx']}-{i}/800/600",
                )

            for customer_name, rating, comment in [
                ("Sanduni Wickramasinghe", 5, "Absolutely wonderful service, highly recommended!"),
                ("Ruwan Bandara", 4, "Great experience overall, would book again."),
            ]:
                Review.objects.get_or_create(
                    agent=agent, customer_name=customer_name,
                    defaults=dict(rating=rating, comment=comment),
                )

            VendorNotification.objects.get_or_create(
                vendor=agent, title="New review received",
                defaults=dict(message="You've received a new 5-star review.", is_read=False),
            )
            VendorNotification.objects.get_or_create(
                vendor=agent, title="Package status updated",
                defaults=dict(message="One of your packages has a new approval status.", is_read=True),
            )

            agents[spec['idx']] = agent
            self.stdout.write(f"  vendor #{spec['idx']}: {spec['name']} ({'new' if created else 'existing'})")

        return agents

    # ------------------------------------------------------------------
    # Venues
    # ------------------------------------------------------------------
    def seed_venues(self):
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding venues..."))
        VENUES = [
            ("Cinnamon Grand Ballroom", "Colombo 03, Western Province", 500, Decimal("850000"),
             "Elegant five-star ballroom in the heart of Colombo, ideal for grand receptions.", "active"),
            ("Galle Face Garden Pavilion", "Colombo 02, Western Province", 300, Decimal("600000"),
             "Oceanfront garden venue with panoramic sunset views.", "active"),
            ("Kandy Hill Resort", "Kandy, Central Province", 200, Decimal("400000"),
             "Scenic hillside resort surrounded by tea estates, perfect for intimate weddings.", "active"),
            ("Jetwing Blue Negombo", "Negombo, Western Province", 400, Decimal("700000"),
             "Beachfront resort venue with indoor & outdoor reception options.", "active"),
        ]
        for name, location, capacity, price, description, status in VENUES:
            Venue.objects.get_or_create(
                venue_name=name,
                defaults=dict(location=location, capacity=capacity, price=price, description=description, status=status),
            )
        self.stdout.write(f"  {len(VENUES)} venues ensured")

    # ------------------------------------------------------------------
    # 3. Wedding-only couple + family member
    # ------------------------------------------------------------------
    def seed_wedding_couple(self, agents):
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding wedding-only couple..."))

        groom, _ = get_or_create_user(
            "demo_couple_ruwan@example.com", first_name="Ruwan", last_name="Bandara",
            phone="0771234601", role='seeker', service_mode='wedding_only',
            date_of_birth=datetime.date(1991, 4, 12),
        )
        bride, _ = get_or_create_user(
            "demo_couple_amaya@example.com", first_name="Amaya", last_name="Bandara",
            phone="0771234602", role='seeker', service_mode='wedding_only',
            date_of_birth=datetime.date(1993, 8, 30),
        )
        family_user, _ = get_or_create_user(
            "demo_family_kumari@example.com", first_name="Kumari", last_name="Bandara",
            phone="0771234603", role='family',
        )

        couple_profile = CoupleProfile.objects.filter(user=groom, partner_user=bride).first()
        if not couple_profile:
            couple_profile = CoupleProfile.objects.create(
                user=groom, partner_user=bride, status='confirmed',
                couple_id=CoupleProfile.generate_couple_id(),
                groom_name="Ruwan Bandara", groom_email=groom.email,
                bride_name="Amaya Bandara", bride_email=bride.email,
                wedding_date=TODAY + datetime.timedelta(days=180),
                guest_count=350, budget_min=Decimal("2000000"), budget_max=Decimal("3500000"),
                special_notes="Traditional Kandyan ceremony followed by a modern reception.",
                district="Colombo", verified=True,
            )

        # Mirror into wedding_services.Couple exactly like ConfirmCoupleView does.
        ws_couple, _ = WSCouple.objects.get_or_create(user_one=groom, user_two=bride)

        FamilyMember.objects.get_or_create(
            owner=groom, email=family_user.email,
            defaults=dict(name="Kumari Bandara", relation="Mother", user=family_user),
        )

        wedding_request, _ = WeddingServiceRequest.objects.get_or_create(
            submitted_by=groom, couple=ws_couple,
            defaults=dict(
                full_name="Ruwan & Amaya Bandara", email=groom.email, phone=groom.phone,
                wedding_date=couple_profile.wedding_date, location="Colombo",
                guest_count=350, budget=Decimal("3000000"), wedding_style="Traditional",
                meal_type="Buffet", notes="Looking for photography and catering vendors.",
                status='approved',
            )
        )
        categories = list(ServiceCategory.objects.filter(key__in=["photography", "catering", "venue"]))
        if categories:
            wedding_request.services.set(categories)

        ServiceUnlock.objects.update_or_create(
            couple=ws_couple,
            defaults=dict(
                wedding_request=wedding_request, user_one_consent=True, user_two_consent=True,
                unlocked_at=timezone.now(),
            )
        )

        photographer_user = agents[1].user
        ChatRequest.objects.get_or_create(
            from_user=groom, to_user=photographer_user,
            defaults=dict(message="Hi! We'd love to discuss your photography packages for our wedding.",
                           status='accepted', responded_at=timezone.now()),
        )
        ChatRequest.objects.get_or_create(
            from_user=bride, to_user=agents[2].user,
            defaults=dict(message="Hello, could you share catering menu options for 350 guests?",
                           status='pending'),
        )

        convo, _ = ensure_conversation(groom, photographer_user)
        if not convo.messages.exists():
            msgs = [
                (groom, "Hi! We'd love to discuss your photography packages for our wedding in December."),
                (photographer_user, "Hi Ruwan, thanks for reaching out! We'd recommend our Premium Cinematic Package for a 350-guest wedding."),
                (groom, "Sounds great, can you send over a sample gallery?"),
            ]
            last_msg = None
            for sender, content in msgs:
                last_msg = Message.objects.create(conversation=convo, sender=sender, content=content)
            convo.last_message_at = last_msg.created_at
            convo.save(update_fields=['last_message_at'])

        self.stdout.write(f"  couple: {couple_profile.couple_id} (Ruwan & Amaya), family member: Kumari")
        return couple_profile, family_user

    # ------------------------------------------------------------------
    # Proposal + payments
    # ------------------------------------------------------------------
    def seed_proposal_and_payments(self, couple_profile, agents):
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding proposal & payments..."))

        photo_pkg = ServicePackage.objects.filter(agent=agents[1], status='approved').order_by('id').first()
        catering_pkg = ServicePackage.objects.filter(agent=agents[2], status='approved').order_by('id').first()

        proposal, created = Proposal.objects.get_or_create(
            couple=couple_profile, source=Proposal.SOURCE_COUPLE,
            couple_notes="Demo seed proposal — photography + catering for our December wedding.",
            defaults=dict(status=Proposal.STATUS_CONFIRMED),
        )

        for pkg in (photo_pkg, catering_pkg):
            if pkg:
                ProposalItem.objects.get_or_create(
                    proposal=proposal, package=pkg,
                    defaults={'price_snapshot': pkg.price},
                )

        # NOTE: Proposal.compute_totals()/set_pencil_booked() reference
        # settings.SERVICE_FEE_RATE / ADVANCE_FRACTION / PENCIL_BOOKING_HOURS,
        # none of which are defined anywhere in config/settings.py — that
        # method is dead/broken. Totals are computed manually here instead.
        if created or proposal.subtotal == 0:
            subtotal = sum((item.price_snapshot for item in proposal.items.all()), Decimal("0"))
            fee = (subtotal * Decimal("0.10")).quantize(Decimal("0.01"))
            total = subtotal + fee
            advance = (total * Decimal("0.30")).quantize(Decimal("0.01"))
            proposal.subtotal = subtotal
            proposal.service_fee = fee
            proposal.total = total
            proposal.advance_amount = advance
            proposal.balance_amount = total - advance
            proposal.status = Proposal.STATUS_CONFIRMED
            proposal.save()

        Payment.objects.get_or_create(
            gateway_ref="demo-proposal-advance-1",
            defaults=dict(user=couple_profile.user, purpose='booking',
                           amount_lkr=proposal.advance_amount, status='completed'),
        )
        Payment.objects.get_or_create(
            gateway_ref="demo-proposal-balance-1",
            defaults=dict(user=couple_profile.user, purpose='booking',
                           amount_lkr=proposal.balance_amount, status='pending'),
        )

        self.stdout.write(f"  proposal #{proposal.id} for couple {couple_profile.couple_id}, "
                           f"total Rs.{proposal.total}")

    # ------------------------------------------------------------------
    # Notifications
    # ------------------------------------------------------------------
    def seed_notifications(self, seekers, couple_profile, family_user, agents):
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding notifications..."))

        NOTIFS = [
            (seekers[4]['user'], 'like', 'New interest received',
             'Chamara Perera is interested in you.', seekers[1]['user']),
            (seekers[1]['user'], 'match', "It's a mutual match!",
             'You and Sanduni Wickramasinghe matched with each other.', seekers[4]['user']),
            (seekers[5]['user'], 'like', 'New interest received',
             'Nuwan Fernando is interested in you.', seekers[2]['user']),
            (couple_profile.user, 'system', 'Proposal confirmed',
             'Your wedding proposal (photography + catering) has been confirmed.', None),
            (couple_profile.partner_user, 'message', 'New message from your photographer',
             'Colombo Capture Studios sent you a message about your booking.', None),
            (family_user, 'system', 'Welcome to the family dashboard',
             "You've been linked to Ruwan & Amaya's wedding planning dashboard.", None),
            (agents[1].user, 'approval', 'Package approved',
             'Your "Classic Photography Package" has been approved and is now live.', None),
        ]
        for user, ntype, title, body, related_user in NOTIFS:
            Notification.objects.get_or_create(
                user=user, title=title,
                defaults=dict(notification_type=ntype, body=body, related_user=related_user),
            )
        self.stdout.write(f"  {len(NOTIFS)} notifications ensured")

    # ------------------------------------------------------------------
    def print_counts(self):
        self.stdout.write(self.style.MIGRATE_HEADING("\nFinal per-model counts:"))
        rows = [
            ("accounts.User", User.objects.count()),
            ("matchmaking.PersonalInfo", MMPersonalInfo.objects.count()),
            ("matchmaking.PartnerPreference", MMPartnerPreference.objects.count()),
            ("profiles.Profile", Profile.objects.count()),
            ("profiles.Horoscope", Horoscope.objects.count()),
            ("profiles.HardConstraint", HardConstraint.objects.count()),
            ("profiles.SoftPreference", SoftPreference.objects.count()),
            ("profiles.MatchInterest", MatchInterest.objects.count()),
            ("profiles.MatchResult", MatchResult.objects.count()),
            ("vendors.ServiceAgent", ServiceAgent.objects.count()),
            ("vendors.ServicePackage", ServicePackage.objects.count()),
            ("vendors.Availability", Availability.objects.count()),
            ("vendors.PortfolioImage", PortfolioImage.objects.count()),
            ("vendors.Review", Review.objects.count()),
            ("vendors.Notification", VendorNotification.objects.count()),
            ("venues.Venue", Venue.objects.count()),
            ("payments.Payment", Payment.objects.count()),
            ("wedding.CoupleProfile", CoupleProfile.objects.count()),
            ("wedding_services.Couple", WSCouple.objects.count()),
            ("wedding_services.FamilyMember", FamilyMember.objects.count()),
            ("wedding_services.ServiceUnlock", ServiceUnlock.objects.count()),
            ("wedding_services.WeddingServiceRequest", WeddingServiceRequest.objects.count()),
            ("wedding_services.ChatRequest", ChatRequest.objects.count()),
            ("proposals.Proposal", Proposal.objects.count()),
            ("proposals.ProposalItem", ProposalItem.objects.count()),
            ("messaging.Conversation", Conversation.objects.count()),
            ("messaging.Message", Message.objects.count()),
            ("notifications_app.Notification", Notification.objects.count()),
        ]
        width = max(len(r[0]) for r in rows) + 2
        for name, count in rows:
            self.stdout.write(f"  {name.ljust(width)} {count}")
