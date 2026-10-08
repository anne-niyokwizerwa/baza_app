from datetime import timedelta

from django.db import models
from django.core.validators import MaxValueValidator, MinValueValidator
from django.contrib.auth.models import User
from django.utils import timezone


# =========================================================
# QUESTION
# =========================================================

class Question(models.Model):

    CATEGORY_CHOICES = [
        ("General", "General"),
        ("Electronics", "Electronics"),
        ("Furniture", "Furniture"),
        ("Clothing", "Clothing"),
        ("Food", "Food"),
        ("Transport", "Transport"),
        ("Housing", "Housing"),
        ("Services", "Services"),
        ("Other", "Other"),
    ]

    AREA_CHOICES = [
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
        ("Kiyovu", "Kiyovu"),
        ("Muhima", "Muhima"),
        ("Gikondo", "Gikondo"),
        ("Kicukiro", "Kicukiro"),
        ("Kanombe", "Kanombe"),
        ("Other", "Other"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="questions",
        null=True,
        blank=True
    )

    question = models.TextField()

    category = models.CharField(
        max_length=30,
        choices=CATEGORY_CHOICES,
        default="General",
    )

    area = models.CharField(
        max_length=40,
        choices=AREA_CHOICES,
        default="Kigali-wide",
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.question


# =========================================================
# ANSWER
# =========================================================

class Answer(models.Model):

    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="answers"
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="answers",
        null=True,
        blank=True
    )

    answer = models.TextField()

    upvotes = models.PositiveIntegerField(
        default=0
    )

    is_best = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.answer


# =========================================================
# ANSWER UPVOTE
# =========================================================

class AnswerUpvote(models.Model):

    answer = models.ForeignKey(
        Answer,
        on_delete=models.CASCADE,
        related_name="upvote_records"
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="answer_upvotes"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["answer", "user"],
                name="unique_answer_upvote"
            )
        ]

    def __str__(self):
        return f"{self.user.username} upvoted answer {self.answer.id}"


# =========================================================
# PROFILE
# =========================================================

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
        related_name="profile"
    )

    full_name = models.CharField(
        max_length=150,
        blank=True
    )

    phone = models.CharField(
        max_length=20,
        blank=True
    )

    location = models.CharField(
        max_length=150,
        blank=True
    )

    bio = models.TextField(
        blank=True
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="Asker"
    )

    points = models.PositiveIntegerField(
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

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

    CATEGORY_CHOICES = [
        ("Electronics", "Electronics"),
        ("Furniture", "Furniture"),
        ("Clothing", "Clothing"),
        ("Food", "Food"),
        ("Transport", "Transport"),
        ("Housing", "Housing"),
        ("Services", "Services"),
        ("Other", "Other"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="vendor"
    )

    business_name = models.CharField(
        max_length=150
    )

    description = models.TextField(
        blank=True
    )

    phone = models.CharField(
        max_length=20
    )

    location = models.CharField(
        max_length=150
    )

    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES
    )

    services = models.TextField(
        blank=True
    )

    is_verified = models.BooleanField(
        default=False
    )

    verification_status = models.CharField(
        max_length=24,
        choices=VERIFICATION_STATUS_CHOICES,
        default=STATUS_PENDING,
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def save(self, *args, **kwargs):
        self.is_verified = self.verification_status == self.STATUS_VERIFIED
        super().save(*args, **kwargs)

    def __str__(self):
        return self.business_name


class Product(models.Model):

    vendor = models.ForeignKey(
        Vendor,
        on_delete=models.CASCADE,
        related_name="products",
    )

    name = models.CharField(
        max_length=150
    )

    description = models.TextField(
        blank=True
    )

    price_rwf = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    is_available = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.name} ({self.vendor.business_name})"


class Offer(models.Model):

    STATUS_PENDING = "Pending"
    STATUS_ACCEPTED = "Accepted"
    STATUS_IGNORED = "Ignored"
    STATUS_DECLINED = STATUS_IGNORED
    STATUS_EXPIRED = "Expired"
    PURCHASE_BOUGHT = "Bought"
    PURCHASE_NOT_BOUGHT = "Did not buy"

    PURCHASE_OUTCOME_CHOICES = [
        (PURCHASE_BOUGHT, PURCHASE_BOUGHT),
        (PURCHASE_NOT_BOUGHT, PURCHASE_NOT_BOUGHT),
    ]

    STATUS_CHOICES = [
        (STATUS_PENDING, STATUS_PENDING),
        (STATUS_ACCEPTED, STATUS_ACCEPTED),
        (STATUS_IGNORED, STATUS_IGNORED),
        (STATUS_EXPIRED, STATUS_EXPIRED),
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

    note = models.TextField(
        blank=True,
        default="",
    )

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

    purchase_outcome = models.CharField(
        max_length=16,
        choices=PURCHASE_OUTCOME_CHOICES,
        blank=True,
        default="",
    )

    purchase_reported_at = models.DateTimeField(
        null=True,
        blank=True,
    )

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

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.offer.vendor.business_name}: {self.rating}/5"


# =========================================================
# CHAT MESSAGE
# =========================================================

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
    