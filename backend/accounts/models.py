from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models

# Create your models here.
class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)

class User(AbstractUser):
    username = None
    ROLES = [
        ('seeker', 'Marriage Seeker'),
        ('couple', 'Couple'),
        ('agent', 'Service Agent'),
        ('family', 'Family Member'),
        ('subadmin', 'Sub Admin'),
        ('admin', 'Admin'),
    ]

    email         = models.EmailField(unique=True)
    role          = models.CharField(max_length=20, choices=ROLES, blank=True)       # blank=True for Google users
    first_name    = models.CharField(max_length=50, blank=True)
    last_name     = models.CharField(max_length=50, blank=True)
    phone         = models.CharField(max_length=20, blank=True)
    is_verified   = models.BooleanField(default=True)                                # True by default now
    is_active     = models.BooleanField(default=True)
    is_staff      = models.BooleanField(default=False)
    is_superuser  = models.BooleanField(default=False)
    created_at    = models.DateTimeField(auto_now_add=True)

    # Google auth fields
    google_sub    = models.CharField(max_length=255, blank=True, null=True, unique=True, db_index=True)
    auth_provider = models.CharField(max_length=20, default='email')  # 'email' | 'google'

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = []   # removed first_name

    objects = UserManager()

    @property
    def profile_complete(self):
        return bool(self.role and self.phone)

    def __str__(self):
        return self.email

    def has_perm(self, perm, obj=None):
        return self.is_superuser

    def has_module_perms(self, app_label):
        return self.is_superuser


class OTPToken(models.Model):
    user       = models.ForeignKey(User, on_delete=models.CASCADE, related_name='otp_tokens')
    token      = models.CharField(max_length=6)
    expires_at = models.DateTimeField()
    used       = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} - {self.token}"

class KYCDocument(models.Model):
    STATUS_CHOICES = [
        ('pending',  'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    ]
    DOC_TYPES = [
        ('nic',            'National Identity Card'),
        ('passport',       'Passport'),
        ('driver_license', 'Driver License'),
    ]

    user        = models.ForeignKey(User, on_delete=models.CASCADE, related_name='kyc_documents')
    doc_type    = models.CharField(max_length=50)
    doc_url     = models.URLField()
    side        = models.CharField(max_length=10, default='front')
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_kyc_documents')
    reviewed_at = models.DateTimeField(null=True, blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} - {self.doc_type} ({self.status})"

class RolePermission(models.Model):
    role       = models.CharField(max_length=20)
    permission = models.CharField(max_length=100)

    class Meta:
        unique_together = ('role', 'permission')

    def __str__(self):
        return f"{self.role} - {self.permission}"


class Report(models.Model):
    REASONS = [
        ('fake_photos',   'Fake or stolen photos'),
        ('false_info',    'False personal information'),
        ('harassment',    'Harassment or abuse'),
        ('money_request', 'Requesting money'),
        ('suspicious',    'Suspicious behaviour'),
        ('other',         'Other'),
    ]
    STATUS = [
        ('open',      'Open'),
        ('actioned',  'Actioned'),
        ('dismissed', 'Dismissed'),
    ]
    reporter      = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports_made')
    reported_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports_received')
    reason        = models.CharField(max_length=30, choices=REASONS)
    description   = models.TextField(blank=True)
    status        = models.CharField(max_length=20, choices=STATUS, default='open')
    reviewed_by   = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='reports_reviewed')
    created_at    = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.reporter.email} → {self.reported_user.email} ({self.reason})'


class FraudFlag(models.Model):
    TYPES = [
        ('duplicate_account', 'Duplicate Account'),
        ('suspicious_login',  'Suspicious Login'),
        ('bot_behaviour',     'Bot Behaviour'),
        ('payment_fraud',     'Payment Anomaly'),
        ('kyc_forgery',       'KYC Forgery'),
    ]
    RISK = [
        ('critical', 'Critical'),
        ('high',     'High'),
        ('medium',   'Medium'),
        ('low',      'Low'),
    ]
    user          = models.ForeignKey(User, on_delete=models.CASCADE, related_name='fraud_flags')
    flag_type     = models.CharField(max_length=30, choices=TYPES)
    detail        = models.TextField()
    risk_level    = models.CharField(max_length=10, choices=RISK)
    auto_actioned = models.BooleanField(default=False)
    actioned_by   = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='fraud_actioned')
    created_at    = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.flag_type} — {self.user.email} ({self.risk_level})'


class AuditLog(models.Model):
    actor      = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='audit_actions')
    action     = models.CharField(max_length=60)
    target_id  = models.IntegerField(null=True, blank=True)
    old_value  = models.TextField(blank=True)
    new_value  = models.TextField(blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    timestamp  = models.DateTimeField(auto_now_add=True)
    date_of_birth = models.DateField(null=True, blank=True)

    def __str__(self):
        return f'{self.actor} — {self.action} at {self.timestamp}'