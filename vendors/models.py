from django.db import models
from django.contrib.auth.models import User


class VendorProfile(models.Model):
    PLAN_CHOICES = [
        ('free', 'Free'),
        ('basic', 'Basic'),
        ('pro', 'Pro'),
    ]
    VERIFICATION_CHOICES = [
        ('pending', 'Pending Verification'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='vendor_profile')
    business_name = models.CharField(max_length=200)
    category = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    phone = models.CharField(max_length=20)
    location = models.CharField(max_length=150)
    products_description = models.TextField(blank=True)

    plan = models.CharField(max_length=10, choices=PLAN_CHOICES, default='free')
    plan_started_at = models.DateTimeField(null=True, blank=True)
    plan_expires_at = models.DateTimeField(null=True, blank=True)

    verification = models.CharField(max_length=10, choices=VERIFICATION_CHOICES, default='pending')

    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    reply_time_minutes = models.IntegerField(default=60)
    offers_sent_today = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.business_name} ({self.user.username})"

    @property
    def daily_offer_limit(self):
        return {'free': 0, 'basic': 10, 'pro': 40}.get(self.plan, 0)


class VendorProduct(models.Model):
    vendor = models.ForeignKey(VendorProfile, on_delete=models.CASCADE, related_name='products')
    name = models.CharField(max_length=200)
    price_rwf = models.IntegerField()
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
         return f"{self.name} - {self.price_rwf} RWF"
