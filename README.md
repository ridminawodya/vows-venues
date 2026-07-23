# Vows & Venues

A wedding platform for Sri Lankan families — anonymous matchmaking, a shared wedding-planning dashboard for couples, and a vendor marketplace, all in one system.

**Stack:** Next.js 16 (App Router, Turbopack, Tailwind v4) on the frontend, Django 6 + Django REST Framework on the backend, PostgreSQL (hosted on Supabase).

---

## What's in here

Vows & Venues covers three connected journeys:

1. **Matchmaking** — an anonymous trial flow where prospective brides/grooms fill in personal details and preferences, get shown a compatibility-scored candidate one at a time, and can express interest. Mutual interest + a photo-unlock payment opens real chat; from there a couple can confirm and move into wedding planning together.
2. **Wedding Planning ("Wedding Services")** — once two people are a confirmed couple (via matchmaking *or* a direct partner invite for couples who already know each other), they share one dashboard: per-category preference matching for 10+ service categories (hotel, catering, photography, dowry, etc.), a wedding-requirement form with instant package suggestions, family member access, availability-date tracking, and encrypted couple-to-couple chat.
3. **Vendor Marketplace** — service providers (photographers, caterers, decorators, ...) register, list packages, manage availability and portfolios, and receive booking requests from couples browsing the marketplace.

A **Subadmin panel** sits over all of it: KYC identity verification (required before any account can use its dashboard), reported-user moderation, match-payment review, and user management.

---

## Key features

### For couples / marriage seekers
- Anonymous, gender-opposite matchmaking feed with a weighted compatibility score (age, religion, caste, location, education, occupation, family background, lifestyle, horoscope, shared hobbies/interests).
- "Not Interested" captures *why* (religion, caste, location, age, height, family background, occupation, or free-text) and steers future matches away from that attribute.
- Photo unlock via payment → real-time chat → couple confirmation.
- **Two ways to become a couple:** matched through the algorithm, or invited directly by email — including inviting someone who doesn't have an account yet; they get linked automatically the moment they sign up with that address.
- Shared Wedding Services dashboard: per-category preference matching between partners (locked → conflict → matched/unlocked), with a vendor-package browser to help resolve disagreements.
- Family member invites, availability-date calendar, blocked-profiles list, and account settings.
- Real-time couple chat, **encrypted at rest**.
- Identity (KYC) verification required before the dashboard unlocks — NIC, passport, or driver's license, reviewed by a subadmin.

### For vendors
- Vendor registration with its own KYC step, service packages (pricing, inclusions, images), portfolio, availability calendar, and reviews.
- Dashboard for managing bookings, packages, and profile — gated behind the same KYC approval flow as couples.

### For subadmins
- KYC review queue with full submitter details and real document previews.
- Reported-user moderation, split by matchmaking/couple vs. vendor reports.
- Match/payment review, showing couple-room and confirmed-match status side by side.
- User management (suspend/reinstate), audit log, live stats.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Zustand, Axios, Framer Motion |
| Backend | Django 6, Django REST Framework, SimpleJWT |
| Database | PostgreSQL (Supabase) |
| Auth | JWT (access/refresh) + Google OAuth |
| Chat encryption | Fernet (AES-128 + HMAC) via `cryptography`, transparent at the Django model layer |
| Email | SMTP (Gmail) — OTP password resets, couple-invite notifications |

---

## Project structure

```
vows-venues/
├── backend/                  # Django project (config/ is the settings module)
│   ├── accounts/              # Users, auth, KYC documents, reports, audit log
│   ├── matchmaking/            # Anonymous trial matchmaking, compatibility scoring
│   ├── profiles/               # Real (post-registration) profiles, match interests, chat unlock
│   ├── wedding/                 # CoupleProfile — the confirmed-couple record + invite flow
│   ├── wedding_services/         # Per-category preference matching, requirement forms, family members
│   ├── vendors/                   # Vendor accounts, service packages, availability, reviews
│   ├── venues/, bookings/          # Standalone venue booking (pencil/confirmed bookings)
│   ├── payments/                    # Payment records (photo unlock, etc.)
│   ├── messaging/                    # Conversations + encrypted messages
│   ├── notifications_app/             # In-app notifications
│   ├── analytics/                      # Audit log, snapshots
│   └── account_settings/                # Profile visibility, app preferences
│
└── frontend/                  # Next.js app
    └── src/app/
        ├── matchmaking/         # Anonymous trial wizard + match feed
        ├── proposal_consent/     # Authenticated couple dashboard (marriage_seeker/*)
        ├── marketplace/           # Vendor browsing + vendor dashboard
        ├── registration/           # Auth: login, register, KYC upload, password reset
        └── subadmin/                # Subadmin panel
```

---

## Getting started

### Prerequisites
- Python 3.12+
- Node.js 18+
- A PostgreSQL database (this project points at Supabase by default)

### Backend

```bash
cd backend
pip install -r requirements.txt
```

Create `backend/.env`:

```env
SECRET_KEY=change-me
DB_PASSWORD=your-postgres-password
EMAIL_HOST_USER=your-gmail-address
EMAIL_HOST_PASSWORD=your-gmail-app-password
GOOGLE_CLIENT_ID=your-google-oauth-client-id
MESSAGE_ENCRYPTION_KEY=generate-with-Fernet.generate_key()
```

> ⚠️ Never commit `.env`. Rotate any credential that ever ends up in git history.

```bash
python manage.py migrate
python manage.py runserver
```

API is served at `http://127.0.0.1:8000/api/`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs at `http://localhost:3000`. Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if the backend isn't on `127.0.0.1:8000`.

---

## Security notes

- **KYC gate**: no account — seeker or vendor — can use its dashboard until a subadmin approves submitted identity documents (`GET /api/auth/kyc/status/`).
- **Chat encryption**: message content is encrypted at rest (Fernet) via a transparent Django field — the database only ever stores ciphertext.
- **JWT auth** with silent refresh; rate limiting on register/login/password-reset/KYC-upload endpoints.
- Anonymous matchmaking deliberately withholds name, exact age/height, and contact details until both sides unlock each other.
