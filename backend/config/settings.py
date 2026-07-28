# backend/config/settings.py

import os
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env', override=True)

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.getenv('SECRET_KEY', 'django-insecure-4!1($ldza+tmr!e0nqk96=sigqci70cq)7mntiy*p4ybl(v0_*')

# Encrypts chat message content at rest (see messaging.fields.EncryptedTextField).
# SECURITY WARNING: same rule as SECRET_KEY above — override via env var in
# production; this fallback is dev-only and must never be relied on there.
MESSAGE_ENCRYPTION_KEY = os.getenv('MESSAGE_ENCRYPTION_KEY', '_DrI1ylJFYvwPBT9dsWXZO3HhOhjf3MRN-C2LxPSFYs=')

# Media Files Engine Configuration (Handles User Image Upload Binary Buffers)
# Local disk is only the fallback for when Supabase Storage isn't configured
# (e.g. a dev machine with no bucket set up yet) — see STORAGES below.
MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')

# ── FILE STORAGE (Supabase Storage, via its S3-compatible API) ──
# All FileField/ImageField uploads (KYC docs, profile pictures, chat
# images, etc.) go through Django's default storage, so pointing
# STORAGES["default"] at Supabase Storage is enough — no changes needed
# in models/serializers. querystring_auth signs every URL, so the bucket
# can stay private even though it also holds sensitive KYC documents.
#
# To configure: in the Supabase dashboard, Storage → create a bucket
# (leave "Public bucket" OFF) → Project Settings → Storage → "S3
# Connection" for the endpoint/region, and "New access key" for the
# access key ID/secret. Fill those into backend/.env. Until they're set,
# uploads keep going to local disk above.
SUPABASE_S3_BUCKET_NAME = os.getenv('SUPABASE_S3_BUCKET_NAME')
SUPABASE_S3_ENDPOINT_URL = os.getenv('SUPABASE_S3_ENDPOINT_URL')
SUPABASE_S3_REGION = os.getenv('SUPABASE_S3_REGION', 'ap-south-1')
SUPABASE_S3_ACCESS_KEY_ID = os.getenv('SUPABASE_S3_ACCESS_KEY_ID')
SUPABASE_S3_SECRET_ACCESS_KEY = os.getenv('SUPABASE_S3_SECRET_ACCESS_KEY')

if all([
    SUPABASE_S3_BUCKET_NAME,
    SUPABASE_S3_ENDPOINT_URL,
    SUPABASE_S3_ACCESS_KEY_ID,
    SUPABASE_S3_SECRET_ACCESS_KEY,
]):
    STORAGES = {
        'default': {
            'BACKEND': 'storages.backends.s3.S3Storage',
            'OPTIONS': {
                'bucket_name': SUPABASE_S3_BUCKET_NAME,
                'endpoint_url': SUPABASE_S3_ENDPOINT_URL,
                'region_name': SUPABASE_S3_REGION,
                'access_key': SUPABASE_S3_ACCESS_KEY_ID,
                'secret_key': SUPABASE_S3_SECRET_ACCESS_KEY,
                'signature_version': 's3v4',
                'addressing_style': 'path',
                'default_acl': None,
                'querystring_auth': True,
                'querystring_expire': 3600,
                'file_overwrite': False,
            },
        },
        'staticfiles': {
            'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage',
        },
    }

DEBUG = True

ALLOWED_HOSTS = [
    "127.0.0.1",
    "localhost",
]

# Application definition
INSTALLED_APPS = [
    # Django Built-ins
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.postgres',

    # Third Party Packages
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'django_filters',

    # Unified Project Functional Apps
    'accounts',
    'vendors',
    'venues',
    'bookings',
    'payments',
    'analytics',
    'reports',
    'wedding',
    'algorithm_engine',
    'matchmaking',
    'profiles',
    'proposals',
    'wedding_services',
    'messaging',
    'notifications_app',
    'account_settings',
    'engagements',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # Must be at the very top for CORS to work!
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

# PostgreSQL Database (Supabase Sync)
# Uses Supabase's transaction-mode pooler (port 6543), not the session-mode
# pooler (port 5432) this used to point at. Session mode only allows 15
# concurrent clients total (EMAXCONNSESSION), so any page firing several
# concurrent requests -- e.g. Couple Room's three parallel fetches -- could
# exhaust it and 500 with a Postgres OperationalError. Transaction mode
# multiplexes many logical clients over few real connections, built for
# exactly this "many short-lived requests" pattern.
# CONN_MAX_AGE is deliberately 0 (the default) here: transaction-mode
# poolers manage pooling themselves, and Django holding a connection open
# across requests fights that (and can break on session-level state like
# prepared statements, which PgBouncer transaction mode doesn't support).
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'HOST': 'aws-1-ap-south-1.pooler.supabase.com',
        'PORT': '6543',
        'USER': 'postgres.kgqqdbxkgjerkthbrrmy',
        'NAME': 'postgres',
        'PASSWORD': os.getenv('DB_PASSWORD', ''),
        'OPTIONS': {
            'sslmode': 'require',
        }
    }
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Colombo'
USE_I18N = True
USE_TZ = True

# Static files
STATIC_URL = 'static/'

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Django REST Framework Configuration
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'accounts.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 10,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
}

# Simple JWT Configuration
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': False,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# CORS Origin Controls (UPGRADED for fluid multi-part uploads)
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_ALL_ORIGINS = True  # Allows fluid local development connections seamlessly
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

# Tell Django to use the custom user model rather than the built-in default
AUTH_USER_MODEL = 'accounts.User'

# ── EMAIL (Gmail SMTP) ──
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.getenv('EMAIL_HOST_USER')
EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD')
DEFAULT_FROM_EMAIL = os.getenv('EMAIL_HOST_USER')

# ── GOOGLE OAUTH ──
GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID')

# ── RATE LIMITING CACHE ──
# Uses local memory cache — no Redis needed for development
CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
    }
}

RATELIMIT_USE_CACHE = 'default'
RATELIMIT_ENABLE = True