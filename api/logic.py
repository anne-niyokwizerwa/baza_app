from datetime import timedelta

from django.db.models import Avg, Count
from django.utils import timezone

from .models import Offer, Profile, Question, Vendor, VendorRating, helper_level_from_points


def expire_pending_offers():
    Offer.objects.filter(
        status=Offer.STATUS_PENDING,
        expires_at__lte=timezone.now(),
    ).update(status=Offer.STATUS_EXPIRED)


def refresh_question_status(question):
    if question.status in (Question.STATUS_RESOLVED, Question.STATUS_ARCHIVED):
        return question

    answer_count = question.answers.count()
    has_best = question.answers.filter(is_best=True).exists()
    bought = question.vendor_offers.filter(
        purchase_outcome=Offer.PURCHASE_BOUGHT
    ).exists()

    if has_best or bought:
        question.status = Question.STATUS_RESOLVED
    elif answer_count:
        question.status = Question.STATUS_ANSWERED
    elif question.created_at <= timezone.now() - timedelta(hours=2):
        question.status = Question.STATUS_NEEDS_HELP
    else:
        question.status = Question.STATUS_OPEN

    question.save(update_fields=["status"])
    return question


def add_points(user, amount, promote_helper=True):
    if not user:
        return
    profile, _ = Profile.objects.get_or_create(
        user=user,
        defaults={"role": "Helper"},
    )
    profile.points += amount
    if promote_helper and profile.role == "Asker":
        profile.role = "Helper"
    profile.save()


def profile_level(user):
    if not user:
        return "New", 0
    try:
        profile = user.profile
    except Profile.DoesNotExist:
        return "New", 0
    return helper_level_from_points(profile.points), profile.points


def vendor_offer_score(offer):
    vendor = offer.vendor
    ratings = VendorRating.objects.filter(offer__vendor=vendor).aggregate(
        average=Avg("rating")
    )
    rating = (ratings["average"] or 3) / 5
    reply_minutes = max(vendor.typical_reply_minutes or 60, 1)
    reply_speed = max(0, min(1, 30 / reply_minutes))
    verification = vendor.verification_score()
    area = offer.question.area or ""
    location = vendor.location or ""
    area_match = 1.0 if area == "Kigali-wide" or area.lower() in location.lower() else 0.3
    featured = 0.15 if vendor.plan == Vendor.PLAN_PRO else 0
    return (
        rating * 0.4
        + reply_speed * 0.2
        + verification * 0.2
        + area_match * 0.2
        + featured
    )


def sort_offers(offers):
    return sorted(offers, key=vendor_offer_score, reverse=True)


def vendor_can_send_offer(vendor):
    if vendor.is_suspended:
        return False, "This vendor account is suspended."
    now = timezone.now()
    daily = vendor.daily_offer_limit()
    weekly = vendor.weekly_offer_limit()
    if daily is not None:
        today_count = vendor.offers.filter(created_at__date=now.date()).count()
        if today_count >= daily:
            return False, f"{vendor.plan} plan allows {daily} chat offers a day."
    if weekly is not None:
        week_start = now - timedelta(days=7)
        week_count = vendor.offers.filter(created_at__gte=week_start).count()
        if week_count >= weekly:
            return False, "Free plan allows 2 chat offers a week."
    return True, None


def vendor_buyers_this_month(vendor):
    now = timezone.now()
    return vendor.offers.filter(
        purchase_outcome=Offer.PURCHASE_BOUGHT,
        purchase_reported_at__year=now.year,
        purchase_reported_at__month=now.month,
    ).count()


def questions_asked_today(user):
    start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
    return Question.objects.filter(user=user, created_at__gte=start).count()
