from django.db import models


class UserProfile(models.Model):
    name = models.CharField(max_length=100)
    age = models.IntegerField()
    district = models.CharField(max_length=100, blank=True)
    province = models.CharField(max_length=100, blank=True)
    profession = models.CharField(max_length=100, blank=True)
    photo = models.ImageField(upload_to="profiles/", null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    profile_completion = models.IntegerField(default=0)
    is_identity_revealed = models.BooleanField(default=False)

    def __str__(self):
        return self.name


class FamilyRequirement(models.Model):
    """Saved by FamilyPortal → POST /family/requirements/"""
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="requirements")
    age_min = models.CharField(max_length=10, blank=True)
    age_max = models.CharField(max_length=10, blank=True)
    religion = models.CharField(max_length=50, blank=True)
    province = models.CharField(max_length=100, blank=True)
    education = models.CharField(max_length=100, blank=True)
    profession = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Requirements for {self.user.name}"


class Proposal(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("rejected", "Rejected"),
        ("withdrawn", "Withdrawn"),
    ]

    sender = models.ForeignKey(
        UserProfile, related_name="sent_proposals", on_delete=models.CASCADE
    )
    receiver = models.ForeignKey(
        UserProfile, related_name="received_proposals", on_delete=models.CASCADE
    )
    message = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    compatibility_score = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.sender.name} → {self.receiver.name} ({self.status})"


class Notification(models.Model):
    TYPE_CHOICES = [
        ("proposal", "Proposal"),
        ("consent", "Consent"),
        ("alert", "Alert"),
    ]

    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="notifications")
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default="proposal")
    title = models.CharField(max_length=200)
    message = models.TextField()
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"[{self.type}] {self.title}"
