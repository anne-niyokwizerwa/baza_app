from datetime import timedelta

from django.db import models
from django.core.validators import MaxValueValidator, MinValueValidator
from django.contrib.auth.models import User
from django.utils import timezone


QUESTION_CATEGORIES = [
    ("Prices", "Prices"),
    ("Where to buy", "Where to buy"),
    ("Transport", "Transport"),
    ("Housing", "Housing"),
    ("Services", "Services"),
    ("How to…", "How to…"),
    ("Electronics", "Electronics"),
    ("Furniture", "Furniture"),
    ("Clothing", "Clothing"),
    ("Food", "Food"),
    ("General", "General"),
    ("Other", "Other"),
]

KIGALI_AREAS = [
    ("Kigali-wide", "Kigali-wide"),
    ("Remera", "Remera"),
    ("Kimironko", "Kimironko"),
    ("Kacyiru", "Kacyiru"),
    ("Kimihurura", "Kimihurura"),
    ("Nyarutarama", "Nyarutarama"),
    ("Kibagabaga", "Kibagabaga"),
    ("Gacuriro", "Gacuriro"),
    ("Gisozi", "Gisozi"),
    ("Kinyinya", "Kinyinya"),
    ("Nyabugogo", "Nyabugogo"),
    ("Nyamirambo", "Nyamirambo"),
    ("Town", "Town"),
    ("Kiyovu", "Kiyovu"),
    ("Muhima", "Muhima"),
    ("Gikondo", "Gikondo"),
    ("Kicukiro", "Kicukiro"),
    ("Kanombe", "Kanombe"),
    ("Other", "Other"),
]

LANGUAGES = [
    ("English", "English"),
    ("French", "French"),
    ("Kinyarwanda", "Kinyarwanda"),
]


def helper_level_from_points(points):
    if points >= 500:
        return "Expert"
    if points >= 100:
        return "Trusted"
    return "New"


class Question(models.Model):
    STATUS_OPEN = "open"
    STATUS_ANSWERED = "answered"
    STATUS_RESOLVED = "resolved"
    STATUS_ARCHIVED = "archived"
    STATUS_NEEDS_HELP = "needs_help"

    STATUS_CHOICES = [
        (STATUS_OPEN, "Open"),
        (STATUS_ANSWERED, "Answered"),
        (STATUS_RESOLVED, "Resolved"),
        (STATUS_ARCHIVED, "Archived"),
        (STATUS_NEEDS_HELP, "Needs help"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="questions",
        null=True,
        blank=True,
    )
    question = models.TextField()
    category = models.CharField(
        max_length=30,
        choices=QUESTION_CATEGORIES,
        default="General",
    )
    area = models.CharField(
        max_length=40,
        choices=KIGALI_AREAS,
        default="Kigali-wide",
    )
    language = models.CharField(
        max_length=20,
        choices=LANGUAGES,
        default="English",
    )
    budget_rwf = models.PositiveIntegerField(null=True, blank=True)
    needed_by = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_OPEN,
    )
    offers_allowed = models.BooleanField(default=True)
    ai_suggestion = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.question


class Answer(models.Model):
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="answers",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="answers",
        null=True,
        blank=True,
    )
    answer = models.TextField()
    price_rwf = models.PositiveIntegerField(null=True, blank=True)
    place_seen = models.CharField(max_length=150, blank=True)
    last_confirmed_at = models.DateTimeField(null=True, blank=True)
    confirmations = models.PositiveIntegerField(default=0)
    upvotes = models.PositiveIntegerField(default=0)
    is_best = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def price_date(self):
        return self.last_confirmed_at or self.created_at

    def is_outdated(self):
        if not self.price_rwf:
            return False
        return self.price_date() < timezone.now() - timedelta(days=30)

    def __str__(self):
        return self.answer


class AnswerUpvote(models.Model):
    answer = models.ForeignKey(
        Answer,
        on_delete=models.CASCADE,
        related_name="upvote_records",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="answer_upvotes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["answer", "user"],
                name="unique_answer_upvote",
            )
        ]

    def __str__(self):
        return f"{self.user.username} upvoted answer {self.answer.id}"


class PriceConfirmation(models.Model):
    answer = models.ForeignKey(
        Answer,
        on_delete=models.CASCADE,
        related_name="price_confirmations",
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["answer", "user"],
                name="unique_price_confirmation",
            )
        ]


class Profile(models.Model):
    ROLE_CHOICES = [
        ("Asker", "Asker"),
        ("Helper", "Helper"),
        ("Vendor", "Vendor"),
        ("Moderator", "Moderator"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    full_name = models.CharField(max_length=150, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    location = models.CharField(max_length=150, blank=True)
    bio = models.TextField(blank=True)
    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="Asker",
    )
    points = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def helper_level(self):
        return helper_level_from_points(self.points)

    def __str__(self):
        return self.user.username


class Vendor(models.Model):
    STATUS_PENDING = "Pending Verification"
    STATUS_VERIFIED = "Verified Vendor"
    STATUS_REJECTED = "Rejected"

    VERIFICATION_STATUS_CHOICES = [
        (STATUS_PENDING, STATUS_PENDING),
        (STATUS_VERIFIED, STATUS_VERIFIED),
        (STATUS_REJECTED, STATUS_REJECTED),
    ]

    PLAN_FREE = "Free"
    PLAN_BASIC = "Basic"
    PLAN_PRO = "Pro"
    PLAN_CHOICES = [
        (PLAN_FREE, PLAN_FREE),
        (PLAN_BASIC, PLAN_BASIC),
        (PLAN_PRO, PLAN_PRO),
    ]

    CATEGORY_CHOICES = QUESTION_CATEGORIES

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="vendor",
    )
    business_name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    phone = models.CharField(max_length=20)
    location = models.CharField(max_length=150)
    category = models.CharField(
        max_length=50,
        choices=QUESTION_CATEGORIES,
    )
    services = models.TextField(blank=True)
    is_verified = models.BooleanField(default=False)
    verification_status = models.CharField(
        max_length=24,
        choices=VERIFICATION_STATUS_CHOICES,
        default=STATUS_PENDING,
    )
    plan = models.CharField(
        max_length=12,
        choices=PLAN_CHOICES,
        default=PLAN_FREE,
    )
    plan_activated_at = models.DateTimeField(null=True, blank=True)
    plan_expires_at = models.DateTimeField(null=True, blank=True)
    trial_ends_at = models.DateTimeField(null=True, blank=True)
    typical_reply_minutes = models.PositiveIntegerField(default=60)
    is_suspended = models.BooleanField(default=False)
    confirmed_reports = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.is_verified = self.verification_status == self.STATUS_VERIFIED
        super().save(*args, **kwargs)

    def daily_offer_limit(self):
        if self.plan == self.PLAN_PRO:
            return 40
        if self.plan == self.PLAN_BASIC:
            return 10
        return None

    def weekly_offer_limit(self):
        if self.plan == self.PLAN_FREE:
            return 2
        return None

    def verification_score(self):
        if self.verification_status == self.STATUS_VERIFIED:
            if self.plan == self.PLAN_PRO:
                return 1.0
            return 0.7
        return 0.2

    def __str__(self):
        return self.business_name


class Product(models.Model):
    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.CASCADE,
        related_name="products",
    )
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    price_rwf = models.PositiveIntegerField(null=True, blank=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.vendor.business_name})"


class Offer(models.Model):
    STATUS_PENDING = "Pending"
    STATUS_ACCEPTED = "Accepted"
    STATUS_IGNORED = "Ignored"
    STATUS_DECLINED = STATUS_IGNORED
    STATUS_EXPIRED = "Expired"
    STATUS_REPORTED = "Reported"
    PURCHASE_BOUGHT = "Bought"
    PURCHASE_NOT_BOUGHT = "Did not buy"
    PURCHASE_DECIDING = "Still deciding"

    PURCHASE_OUTCOME_CHOICES = [
        (PURCHASE_BOUGHT, PURCHASE_BOUGHT),
        (PURCHASE_NOT_BOUGHT, PURCHASE_NOT_BOUGHT),
        (PURCHASE_DECIDING, PURCHASE_DECIDING),
    ]

    STATUS_CHOICES = [
        (STATUS_PENDING, STATUS_PENDING),
        (STATUS_ACCEPTED, STATUS_ACCEPTED),
        (STATUS_IGNORED, STATUS_IGNORED),
        (STATUS_EXPIRED, STATUS_EXPIRED),
        (STATUS_REPORTED, STATUS_REPORTED),
    ]

    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.CASCADE,
        related_name="offers",
    )
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="vendor_offers",
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="offers",
    )
    note = models.TextField(blank=True, default="")
    price_rwf = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(
        max_length=12,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
    )
    created_at = models.DateTimeField(
        default=timezone.now,
        editable=False,
    )
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)
    purchase_outcome = models.CharField(
        max_length=16,
        choices=PURCHASE_OUTCOME_CHOICES,
        blank=True,
        default="",
    )
    purchase_reported_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["vendor", "question"],
                name="unique_vendor_question_offer",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.expires_at:
            self.expires_at = self.created_at + timedelta(days=2)
        super().save(*args, **kwargs)

    def follow_up_ready(self):
        if self.status != self.STATUS_ACCEPTED:
            return False
        if self.purchase_outcome:
            return False
        started = self.accepted_at or self.created_at
        return started <= timezone.now() - timedelta(days=3)

    def __str__(self):
        return f"{self.vendor.business_name}: {self.question_id}"


class VendorRating(models.Model):
    offer = models.OneToOneField(
        Offer,
        on_delete=models.CASCADE,
        related_name="rating_record",
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    review = models.TextField(blank=True)
    final_price_rwf = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.offer.vendor.business_name}: {self.rating}/5"


class ChatMessage(models.Model):
    offer = models.ForeignKey(
        Offer,
        on_delete=models.CASCADE,
        related_name="chat_messages",
    )
    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="sent_messages",
    )
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Message by {self.sender.username} on Offer {self.offer_id}"


class Report(models.Model):
    STATUS_OPEN = "open"
    STATUS_CONFIRMED = "confirmed"
    STATUS_DISMISSED = "dismissed"

    offer = models.ForeignKey(
        Offer,
        on_delete=models.CASCADE,
        related_name="reports",
    )
    reporter = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="reports",
    )
    reason = models.CharField(max_length=40)
    details = models.TextField(blank=True)
    status = models.CharField(max_length=12, default=STATUS_OPEN)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["offer", "reporter"],
                name="unique_offer_report",
            )
        ]


class PricePoint(models.Model):
    item = models.CharField(max_length=200)
    area = models.CharField(max_length=40)
    price_rwf = models.PositiveIntegerField()
    source_answer = models.ForeignKey(
        Answer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="price_points",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    last_confirmed_at = models.DateTimeField(auto_now_add=True)
class Payment(models.Model):
    STATUS_PENDING = "pending"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
    ]

    PLAN_BASIC = "basic"
    PLAN_PRO = "pro"
    PLAN_CHOICES = [
        (PLAN_BASIC, "Basic — 5,000 RWF"),
        (PLAN_PRO, "Pro — 15,000 RWF"),
    ]

    PLAN_PRICES = {
        PLAN_BASIC: 5000,
        PLAN_PRO: 15000,
    }

    MONTHS = 1

    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.CASCADE,
        related_name="payments",
    )
    plan = models.CharField(max_length=10, choices=PLAN_CHOICES)
    amount_rwf = models.IntegerField()
    phone_number = models.CharField(max_length=20)
    transaction_id = models.CharField(max_length=60, unique=True)
    status = models.CharField(
        max_length=10, choices=STATUS_CHOICES, default=STATUS_PENDING
    )
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_payments",
    )
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.vendor.business_name} — {self.plan} — {self.status}"


class VendorSubscription(models.Model):
    """
    Optional: keeps a clean history of paid periods.
    """
    vendor = models.ForeignKey(
        Vendor, on_delete=models.CASCADE, related_name="subscriptions"
    )
    plan = models.CharField(max_length=10)
    started_at = models.DateTimeField()
    expires_at = models.DateTimeField()
    payment = models.OneToOneField(
        Payment, on_delete=models.SET_NULL, null=True, blank=True
    )

    def __str__(self):
        return f"{self.vendor.business_name} — {self.plan} until {self.expires_at:%Y-%m-%d}"    
