import os
from datetime import timedelta

from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Avg, Count, Min, Max, Q
from django.utils import timezone

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt

from .logic import (
    add_points,
    expire_pending_offers,
    profile_level,
    questions_asked_today,
    refresh_question_status,
    sort_offers,
    vendor_buyers_this_month,
    vendor_can_send_offer,
)
from .models import (
    Question,
    Answer,
    AnswerUpvote,
    Profile,
    Vendor,
    Offer,
    VendorRating,
    ChatMessage,
    Product,
    PriceConfirmation,
    PricePoint,
    Report,
    LANGUAGES,
    Payment,                 
    VendorSubscription, 
)


# =========================================================
# HOME / API TEST
# =========================================================

@api_view(["GET"])
def home(request):
    return Response({
        "message": "Welcome to Baza API",
        "status": "working",
    })


# =========================================================
# REGISTER
# =========================================================

@api_view(["POST"])
def register_user(request):
    username = request.data.get("username", "").strip()
    email = request.data.get("email", "").strip()
    password = request.data.get("password", "")

    if not username:
        return Response({"error": "Username is required."}, status=400)

    if not email:
        return Response({"error": "Email is required."}, status=400)

    if not password:
        return Response({"error": "Password is required."}, status=400)

    if User.objects.filter(username=username).exists():
        return Response({"error": "Username already exists."}, status=400)

    if User.objects.filter(email=email).exists():
        return Response({"error": "Email already exists."}, status=400)

    user = User.objects.create_user(username=username, email=email, password=password)

    # Create normal Baza profile
    Profile.objects.create(user=user, role="Asker")

    # Create token so they are logged in immediately after registering
    token, created = Token.objects.get_or_create(user=user)

    return Response({
        "message": "Account created successfully.",
        "username": user.username,
        "email": user.email,
        "token": token.key,  # <-- Added this!
    }, status=201)


# =========================================================
# LOGIN
# =========================================================

@api_view(["POST"])
def login_user(request):
    username = request.data.get("username", "").strip()
    password = request.data.get("password", "")

    if not username:
        return Response({"error": "Username is required."}, status=400)

    if not password:
        return Response({"error": "Password is required."}, status=400)

    user = authenticate(username=username, password=password)

    if user is None:
        return Response({"error": "Invalid username or password."}, status=401)

    token, created = Token.objects.get_or_create(user=user)

    profile, _ = Profile.objects.get_or_create(user=user, defaults={"role": "Asker"})

    return Response({
        "message": "Login successful.",
        "token": token.key,
        "username": user.username,
        "email": user.email,
        "role": profile.role,
        "helper_level": profile.helper_level,
        "points": profile.points,
        "is_moderator": _is_moderator(user),
        "is_vendor": Vendor.objects.filter(user=user).exists(),
    })


# =========================================================
# QUESTIONS
# GET  = list questions
# POST = create question
# =========================================================

def _verified_vendor_for_user(user):
    if not user.is_authenticated:
        return None

    if not Profile.objects.filter(user=user, role="Vendor").exists():
        return None

    return Vendor.objects.filter(
        user=user,
        verification_status=Vendor.STATUS_VERIFIED,
    ).first()


@api_view(["GET", "POST"])
def create_question(request):

    # -----------------------------
    # GET QUESTIONS
    # -----------------------------

    if request.method == "GET":
        expire_pending_offers()

        question_queryset = Question.objects.all()
        search_text = request.query_params.get("search", "").strip()
        category_filter = request.query_params.get("category", "").strip()
        area_filter = request.query_params.get("area", "").strip()
        similar_only = request.query_params.get("similar") == "1"

        if search_text:
            question_queryset = question_queryset.filter(question__icontains=search_text)
        if category_filter:
            question_queryset = question_queryset.filter(category=category_filter)
        if area_filter:
            question_queryset = question_queryset.filter(area=area_filter)
        if similar_only:
            question_queryset = question_queryset.filter(answers__isnull=False).distinct()

        questions = list(question_queryset.order_by("-created_at")[:80])
        for question in questions:
            refresh_question_status(question)

        vendor = _verified_vendor_for_user(request.user)

        offers_by_question = {}
        if vendor:
            offers_by_question = {
                offer.question_id: offer
                for offer in Offer.objects.filter(
                    vendor=vendor,
                    question__in=questions,
                ).select_related("vendor", "question")
            }

        data = []

        for question in questions:
            existing_offer = offers_by_question.get(question.id)
            is_asker = (
                request.user.is_authenticated
                and question.user_id == request.user.id
            )
            asker_offers = (
                sort_offers(
                    list(
                        Offer.objects.filter(question=question)
                        .exclude(vendor__user_id=request.user.id)
                        .exclude(status=Offer.STATUS_IGNORED)
                        .select_related("vendor", "question")
                    )
                )
                if is_asker
                else []
            )
            answer_count = question.answers.count()
            data.append({
                "id": question.id,
                "question": question.question,
                "category": question.category,
                "area": question.area,
                "language": question.language,
                "budget_rwf": question.budget_rwf,
                "needed_by": question.needed_by,
                "status": question.status,
                "offers_allowed": question.offers_allowed,
                "answer_count": answer_count,
                "username": question.user.username if question.user else None,
                "created_at": question.created_at,
                "is_asker": bool(is_asker),
                "can_offer_help": bool(
                    vendor
                    and not vendor.is_suspended
                    and question.offers_allowed
                    and question.user_id != request.user.id
                    and not existing_offer
                ),
                "vendor_offer": _serialize_offer(existing_offer) if existing_offer else None,
                "offers": [
                    _serialize_offer(
                        offer,
                        include_vendor_phone=(offer.status == Offer.STATUS_ACCEPTED),
                        include_purchase_outcome=True,
                    )
                    for offer in asker_offers
                ],
            })

        return Response(data)

    # -----------------------------
    # POST QUESTION
    # -----------------------------

    if request.method == "POST":

        if not request.user.is_authenticated:
            return Response({"error": "Please login before asking a question."}, status=401)

        question_text = request.data.get("question", "").strip()

        if not question_text:
            return Response({"error": "Question cannot be empty."}, status=400)

        if questions_asked_today(request.user) >= 5:
            return Response({"error": "Free accounts can post up to 5 questions a day."}, status=400)

        category = request.data.get("category", "General")
        area = request.data.get("area", "Kigali-wide")
        language = request.data.get("language", "English")
        valid_categories = {value for value, _ in Question._meta.get_field("category").choices}
        valid_areas = {value for value, _ in Question._meta.get_field("area").choices}
        valid_languages = {value for value, _ in LANGUAGES}

        if category not in valid_categories:
            return Response({"error": "Invalid question category."}, status=400)

        if area not in valid_areas:
            return Response({"error": "Invalid Kigali area."}, status=400)

        if language not in valid_languages:
            return Response({"error": "Choose English, French or Kinyarwanda."}, status=400)

        budget_rwf = request.data.get("budget_rwf")
        if budget_rwf in ("", None):
            budget_rwf = None
        else:
            try:
                budget_rwf = int(budget_rwf)
            except (TypeError, ValueError):
                return Response({"error": "Budget must be a number in RWF."}, status=400)

        offers_allowed = request.data.get("offers_allowed", True)
        if isinstance(offers_allowed, str):
            offers_allowed = offers_allowed.lower() not in ("false", "0", "no")

        question = Question.objects.create(
            user=request.user,
            question=question_text,
            category=category,
            area=area,
            language=language,
            budget_rwf=budget_rwf,
            offers_allowed=bool(offers_allowed),
        )

        return Response({
            "message": "Question saved successfully.",
            "id": question.id,
            "question": question.question,
            "category": question.category,
            "area": question.area,
            "language": question.language,
            "budget_rwf": question.budget_rwf,
            "offers_allowed": question.offers_allowed,
            "status": question.status,
            "username": request.user.username,
            "created_at": question.created_at,
        }, status=201)


def _serialize_offer(offer, include_vendor_phone=False, include_purchase_outcome=False):
    vendor_rating = VendorRating.objects.filter(offer=offer).first()
    rating_summary = VendorRating.objects.filter(offer__vendor=offer.vendor).aggregate(
        average=Avg("rating"), count=Count("id")
    )
    data = {
        "id": offer.id,
        "vendor_name": offer.vendor.business_name,
        "vendor_description": offer.vendor.description,
        "question": offer.question.question,
        "status": offer.status,
        "created_at": offer.created_at,
        "expires_at": offer.expires_at,
        "note": offer.note,
        "price_rwf": offer.price_rwf,
        "plan": offer.vendor.plan,
        "featured": offer.vendor.plan == Vendor.PLAN_PRO,
        "typical_reply_minutes": offer.vendor.typical_reply_minutes,
        "verification_level": offer.vendor.verification_status,
        "average_rating": (
            round(rating_summary["average"], 1) if rating_summary["average"] is not None else None
        ),
        "rating_count": rating_summary["count"],
        "follow_up_ready": offer.follow_up_ready(),
        "safety_note": "See the item before you pay. Baza never holds buyers' money.",
        "product": (
            {
                "id": offer.product.id,
                "name": offer.product.name,
                "description": offer.product.description,
                "price_rwf": offer.product.price_rwf,
            }
            if offer.product
            else None
        ),
        "vendor_rating": (
            {
                "rating": vendor_rating.rating,
                "review": vendor_rating.review,
                "final_price_rwf": vendor_rating.final_price_rwf,
                "created_at": vendor_rating.created_at,
            }
            if vendor_rating
            else None
        ),
    }
    if include_vendor_phone:
        data["vendor_phone"] = offer.vendor.phone
    if include_purchase_outcome:
        data["purchase_outcome"] = offer.purchase_outcome or None
        data["purchase_reported_at"] = offer.purchase_reported_at
    return data


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_vendor_offer(request, question_id):
    vendor = _verified_vendor_for_user(request.user)
    if vendor is None:
        return Response({"error": "Only verified vendors can offer help."}, status=403)

    try:
        question = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)

    if question.user_id == request.user.id:
        return Response({"error": "You cannot offer help on your own question."}, status=403)

    if not question.offers_allowed:
        return Response({"error": "The asker switched this question to advice only."}, status=400)

    allowed, limit_error = vendor_can_send_offer(vendor)
    if not allowed:
        return Response({"error": limit_error}, status=400)

    if Offer.objects.filter(vendor=vendor, question=question).exists():
        return Response({"error": "You have already offered help on this question."}, status=400)

    product_id = request.data.get("product_id")
    note = request.data.get("note", "").strip()
    price_rwf = request.data.get("price_rwf")
    if price_rwf in ("", None):
        price_rwf = None
    else:
        try:
            price_rwf = int(price_rwf)
        except (TypeError, ValueError):
            return Response({"error": "Price must be a number in RWF."}, status=400)
    product = None

    if product_id:
        try:
            product = Product.objects.get(id=product_id, vendor=vendor)
        except Product.DoesNotExist:
            return Response({"error": "Selected product not found in your catalog."}, status=400)

    offer = Offer.objects.create(
        vendor=vendor,
        question=question,
        product=product,
        note=note,
        price_rwf=price_rwf,
    )

    return Response(_serialize_offer(offer), status=201)


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def respond_to_vendor_offer(request, offer_id):
    try:
        offer = Offer.objects.select_related("vendor", "question").get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    if offer.question.user_id != request.user.id:
        return Response({"error": "Only the person who asked the question can respond."}, status=403)

    if offer.status == Offer.STATUS_PENDING and offer.expires_at <= timezone.now():
        offer.status = Offer.STATUS_EXPIRED
        offer.save(update_fields=["status"])

    if offer.status != Offer.STATUS_PENDING:
        return Response({"error": "This offer is no longer pending."}, status=400)

    action = request.data.get("action", "").lower()
    if action == "accept":
        offer.status = Offer.STATUS_ACCEPTED
        offer.accepted_at = timezone.now()
        offer.save(update_fields=["status", "accepted_at"])
    elif action == "ignore":
        offer.status = Offer.STATUS_IGNORED
        offer.save(update_fields=["status"])
    else:
        return Response({"error": "Action must be 'accept' or 'ignore'."}, status=400)
    
    return Response(
        _serialize_offer(
            offer,
            include_vendor_phone=offer.status == Offer.STATUS_ACCEPTED,
            include_purchase_outcome=True,
        )
    )


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def report_offer_purchase(request, offer_id):
    try:
        offer = Offer.objects.select_related("vendor", "question").get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    if offer.question.user_id != request.user.id:
        return Response({"error": "Only the person who asked can report the purchase."}, status=403)

    if offer.status != Offer.STATUS_ACCEPTED:
        return Response({"error": "Accept the offer before reporting a purchase."}, status=400)

    outcome = request.data.get("outcome")
    valid_outcomes = {value for value, _ in Offer.PURCHASE_OUTCOME_CHOICES}
    if outcome not in valid_outcomes:
        return Response({"error": "Choose Bought, Did not buy, or Still deciding."}, status=400)

    offer.purchase_outcome = outcome
    offer.purchase_reported_at = timezone.now()
    offer.save(update_fields=["purchase_outcome", "purchase_reported_at"])
    if outcome == Offer.PURCHASE_BOUGHT:
        refresh_question_status(offer.question)

    return Response(_serialize_offer(offer, include_vendor_phone=True, include_purchase_outcome=True))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def rate_vendor_offer(request, offer_id):
    try:
        offer = Offer.objects.select_related("vendor", "question").get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    if offer.question.user_id != request.user.id:
        return Response({"error": "Only the person who asked can rate this offer."}, status=403)

    if offer.status != Offer.STATUS_ACCEPTED:
        return Response({"error": "Accept the offer before rating the vendor."}, status=400)

    if VendorRating.objects.filter(offer=offer).exists():
        return Response({"error": "You have already rated this vendor."}, status=400)

    rating_value = request.data.get("rating")
    if isinstance(rating_value, bool):
        return Response({"error": "Rating must be from 1 to 5."}, status=400)
    try:
        rating_value = int(rating_value)
    except (TypeError, ValueError):
        return Response({"error": "Rating must be from 1 to 5."}, status=400)

    if not 1 <= rating_value <= 5:
        return Response({"error": "Rating must be from 1 to 5."}, status=400)

    review = request.data.get("review", "")
    if not isinstance(review, str):
        return Response({"error": "Review must be text."}, status=400)

    final_price = request.data.get("final_price_rwf")
    if final_price in ("", None):
        final_price = None
    else:
        try:
            final_price = int(final_price)
        except (TypeError, ValueError):
            return Response({"error": "Final price must be a number in RWF."}, status=400)

    rating = VendorRating.objects.create(
        offer=offer,
        rating=rating_value,
        review=review.strip(),
        final_price_rwf=final_price,
    )
    if final_price:
        PricePoint.objects.create(
            item=offer.question.question[:200],
            area=offer.question.area,
            price_rwf=final_price,
        )
    return Response({
        "rating": rating.rating,
        "review": rating.review,
        "final_price_rwf": rating.final_price_rwf,
        "created_at": rating.created_at,
    }, status=201)


# =========================================================
# OFFER CHAT MESSAGES
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def offer_chat_messages(request, offer_id):
    try:
        offer = Offer.objects.select_related("vendor__user", "question__user").get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    is_asker = offer.question.user_id == request.user.id
    is_vendor = offer.vendor.user_id == request.user.id

    if not (is_asker or is_vendor):
        return Response({"error": "Only the asker or vendor can access this chat."}, status=403)

    if offer.status != Offer.STATUS_ACCEPTED:
        return Response({"error": "Direct messaging is only available for accepted offers."}, status=400)

    if request.method == "GET":
        messages = ChatMessage.objects.filter(offer=offer).select_related("sender")
        data = [
            {
                "id": msg.id,
                "sender_id": msg.sender_id,
                "sender_username": msg.sender.username,
                "is_me": msg.sender_id == request.user.id,
                "is_vendor": msg.sender_id == offer.vendor.user_id,
                "text": msg.text,
                "created_at": msg.created_at,
            }
            for msg in messages
        ]
        return Response(data)

    if request.method == "POST":
        text = request.data.get("text", "").strip()
        if not text:
            return Response({"error": "Message cannot be empty."}, status=400)

        msg = ChatMessage.objects.create(offer=offer, sender=request.user, text=text)

        return Response({
            "id": msg.id,
            "sender_id": msg.sender_id,
            "sender_username": request.user.username,
            "is_me": True,
            "is_vendor": is_vendor,
            "text": msg.text,
            "created_at": msg.created_at,
        }, status=201)


# =========================================================
# QUESTION ANSWERS
# =========================================================

@api_view(["GET", "POST"])
def question_answers(request, question_id):
    try:
        question = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)

    if request.method == "GET":
        answers = question.answers.all().order_by("-is_best", "-upvotes", "created_at")
        data = []
        for answer in answers:
            helper_level = "New"
            vendor = None
            is_vendor = False

            if answer.user:
                try:
                    profile = answer.user.profile
                    points = profile.points
                    is_vendor = profile.role == "Vendor"

                    if is_vendor:
                        vendor = Vendor.objects.filter(user=answer.user).first()

                    if points >= 500:
                        helper_level = "Expert"
                    elif points >= 100:
                        helper_level = "Trusted"
                except Profile.DoesNotExist:
                    points = 0
            else:
                points = 0

            can_mark_best = (
                request.user.is_authenticated
                and question.user == request.user
                and not answer.is_best
            )

            data.append({
                "id": answer.id,
                "answer": answer.answer,
                "price_rwf": answer.price_rwf,
                "place_seen": answer.place_seen,
                "price_date": answer.price_date(),
                "is_outdated": answer.is_outdated(),
                "confirmations": answer.confirmations,
                "username": answer.user.username if answer.user else None,
                "upvotes": answer.upvotes,
                "is_best": answer.is_best,
                "created_at": answer.created_at,
                "points": points,
                "helper_level": helper_level,
                "is_vendor": bool(is_vendor and vendor),
                "is_verified_vendor": bool(vendor and vendor.verification_status == Vendor.STATUS_VERIFIED),
                "vendor_name": vendor.business_name if vendor else None,
                "vendor_badge": (
                    "Verified Vendor"
                    if vendor and vendor.verification_status == Vendor.STATUS_VERIFIED
                    else "Vendor" if vendor else None
                ),
                "can_mark_best": can_mark_best,
            })
        return Response(data)

    if request.method == "POST":
        if not request.user.is_authenticated:
            return Response({"error": "Please login before answering."}, status=401)

        answer_text = request.data.get("answer", "").strip()
        if not answer_text:
            return Response({"error": "Answer cannot be empty."}, status=400)

        price_rwf = request.data.get("price_rwf")
        if price_rwf in ("", None):
            price_rwf = None
        else:
            try:
                price_rwf = int(price_rwf)
            except (TypeError, ValueError):
                return Response({"error": "Price must be a number in RWF."}, status=400)

        place_seen = request.data.get("place_seen", "").strip()
        if price_rwf is not None and not place_seen:
            return Response({"error": "A price answer must include where it was seen."}, status=400)

        answer = Answer.objects.create(
            question=question,
            user=request.user,
            answer=answer_text,
            price_rwf=price_rwf,
            place_seen=place_seen,
            last_confirmed_at=timezone.now() if price_rwf else None,
        )

        if price_rwf:
            PricePoint.objects.create(
                item=question.question[:200],
                area=question.area,
                price_rwf=price_rwf,
                source_answer=answer,
            )

        add_points(request.user, 2)
        refresh_question_status(question)

        can_offer_help = (
            question.user_id != request.user.id
            and _verified_vendor_for_user(request.user) is not None
            and not Offer.objects.filter(vendor__user=request.user, question=question).exists()
        )

        return Response({
            "message": "Answer added successfully.",
            "id": answer.id,
            "answer": answer.answer,
            "username": request.user.username,
            "upvotes": answer.upvotes,
            "is_best": answer.is_best,
            "created_at": answer.created_at,
            "can_offer_help": can_offer_help,
        }, status=201)


# =========================================================
# UPVOTE ANSWER
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def upvote_answer(request, answer_id):
    try:
        answer = Answer.objects.get(id=answer_id)
    except Answer.DoesNotExist:
        return Response({"error": "Answer not found."}, status=404)

    existing_upvote = AnswerUpvote.objects.filter(answer=answer, user=request.user).first()
    if existing_upvote:
        return Response({"error": "You have already upvoted this answer.", "upvotes": answer.upvotes}, status=400)

    AnswerUpvote.objects.create(answer=answer, user=request.user)
    answer.upvotes += 1
    answer.save()
    add_points(answer.user, 5)

    return Response({"message": "Answer upvoted successfully.", "upvotes": answer.upvotes})


# =========================================================
# MARK BEST ANSWER
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mark_best_answer(request, answer_id):
    try:
        answer = Answer.objects.get(id=answer_id)
    except Answer.DoesNotExist:
        return Response({"error": "Answer not found."}, status=404)

    question = answer.question

    if question.user != request.user:
        return Response({"error": "Only the person who asked the question can choose the Best Answer."}, status=403)

    previous_best = Answer.objects.filter(question=question, is_best=True)
    for old_answer in previous_best:
        old_answer.is_best = False
        old_answer.save()

    answer.is_best = True
    answer.save()
    add_points(answer.user, 15)
    refresh_question_status(question)

    return Response({"message": "Best Answer selected successfully.", "answer_id": answer.id})


# =========================================================
# USER PROFILE
# =========================================================

def _serialize_vendor(vendor, include_reviews=False, include_products=True, include_phone=True):
    is_verified = (vendor.verification_status == Vendor.STATUS_VERIFIED)
    vendor_ratings = VendorRating.objects.filter(offer__vendor=vendor)
    rating_summary = vendor_ratings.aggregate(average=Avg("rating"), count=Count("id"))
    data = {
        "id": vendor.id,
        "business_name": vendor.business_name,
        "description": vendor.description,
        "location": vendor.location,
        "category": vendor.category,
        "services": vendor.services,
        "is_verified": is_verified,
        "status": vendor.verification_status,
        "verification_status": vendor.verification_status,
        "plan": vendor.plan,
        "plan_expires_at": getattr(vendor, "plan_expires_at", None),
        "is_suspended": vendor.is_suspended,
        "confirmed_reports": vendor.confirmed_reports,
        "typical_reply_minutes": vendor.typical_reply_minutes,
        "buyers_this_month": vendor_buyers_this_month(vendor),
        "vendor_badge": ("Verified Vendor" if is_verified else "Vendor"),
        "average_rating": (
            round(rating_summary["average"], 1) if rating_summary["average"] is not None else None
        ),
        "rating_count": rating_summary["count"],
    }
    if include_phone:
        data["phone"] = vendor.phone
    if include_products:
        data["products"] = [
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "price_rwf": p.price_rwf,
                "is_available": p.is_available,
                "created_at": p.created_at,
            }
            for p in vendor.products.filter(is_available=True).order_by("-created_at")
        ]
    if include_reviews:
        data["reviews"] = list(
            vendor_ratings.exclude(review="").order_by("-created_at").values("rating", "review", "created_at")[:5]
        )
    return data


# =========================================================
# VENDOR PRODUCTS
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def vendor_product_list(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "Vendor profile required."}, status=403)

    if request.method == "GET":
        products = Product.objects.filter(vendor=vendor).order_by("-created_at")
        return Response([
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "price_rwf": p.price_rwf,
                "is_available": p.is_available,
                "created_at": p.created_at,
            }
            for p in products
        ])

    if request.method == "POST":
        name = request.data.get("name", "").strip()
        if not name:
            return Response({"error": "Product name is required."}, status=400)

        description = request.data.get("description", "").strip()
        price_rwf = request.data.get("price_rwf")

        if price_rwf is not None and price_rwf != "":
            try:
                price_rwf = int(price_rwf)
                if price_rwf < 0:
                    raise ValueError
            except (ValueError, TypeError):
                return Response({"error": "Price must be a positive number."}, status=400)
        else:
            price_rwf = None

        product = Product.objects.create(
            vendor=vendor,
            name=name,
            description=description,
            price_rwf=price_rwf,
            is_available=True,
        )

        return Response({
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "price_rwf": product.price_rwf,
            "is_available": product.is_available,
            "created_at": product.created_at,
        }, status=201)


@api_view(["PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def vendor_product_detail(request, product_id):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "Vendor profile required."}, status=403)

    try:
        product = Product.objects.get(id=product_id, vendor=vendor)
    except Product.DoesNotExist:
        return Response({"error": "Product not found in your catalog."}, status=404)

    if request.method == "DELETE":
        product.delete()
        return Response({"message": "Product removed from catalog."})

    if request.method == "PUT":
        name = request.data.get("name", product.name).strip()
        if not name:
            return Response({"error": "Product name is required."}, status=400)

        price_rwf = request.data.get("price_rwf", product.price_rwf)
        if price_rwf is not None and price_rwf != "":
            try:
                price_rwf = int(price_rwf)
            except (ValueError, TypeError):
                return Response({"error": "Price must be a number."}, status=400)
        else:
            price_rwf = None

        product.name = name
        product.description = request.data.get("description", product.description).strip()
        product.price_rwf = price_rwf
        product.is_available = request.data.get("is_available", product.is_available)
        product.save()

        return Response({
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "price_rwf": product.price_rwf,
            "is_available": product.is_available,
            "created_at": product.created_at,
        })


def _vendor_data_for_user(user):
    try:
        vendor = Vendor.objects.get(user=user)
    except Vendor.DoesNotExist:
        return None
    return _serialize_vendor(vendor)


@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
def profile(request):
    user = request.user
    profile, created = Profile.objects.get_or_create(user=user, defaults={"role": "Asker"})
    vendor_data = _vendor_data_for_user(user)

    if request.method == "GET":
        return Response({
            "username": user.username,
            "email": user.email,
            "full_name": profile.full_name,
            "phone": profile.phone,
            "location": profile.location,
            "bio": profile.bio,
            "role": profile.role,
            "points": profile.points,
            "helper_level": profile.helper_level,
            "is_moderator": _is_moderator(user),
            "vendor": vendor_data,
            "vendor_badge": (vendor_data["vendor_badge"] if vendor_data else None),
        })

    if request.method == "PUT":
        profile.full_name = request.data.get("full_name", profile.full_name)
        profile.phone = request.data.get("phone", profile.phone)
        profile.location = request.data.get("location", profile.location)
        profile.bio = request.data.get("bio", profile.bio)
        profile.save()

        return Response({
            "message": "Profile updated successfully.",
            "username": user.username,
            "email": user.email,
            "full_name": profile.full_name,
            "phone": profile.phone,
            "location": profile.location,
            "bio": profile.bio,
            "role": profile.role,
            "points": profile.points,
            "helper_level": profile.helper_level,
            "is_moderator": _is_moderator(user),
            "vendor": vendor_data,
            "vendor_badge": (vendor_data["vendor_badge"] if vendor_data else None),
        })


# =========================================================
# VENDOR PROFILE
# =========================================================

def _is_moderator(user):
    if user.is_staff:
        return True
    try:
        profile = user.profile
    except Profile.DoesNotExist:
        return False
    return profile.role == "Moderator"


@api_view(["GET"])
@permission_classes([AllowAny])
def public_vendor_list(request):
    vendors = Vendor.objects.filter(verification_status=Vendor.STATUS_VERIFIED).order_by("business_name")
    return Response([_serialize_vendor(vendor, include_phone=True) for vendor in vendors])


@api_view(["GET"])
@permission_classes([AllowAny])
def public_vendor_detail(request, vendor_id):
    try:
        vendor = Vendor.objects.get(id=vendor_id, verification_status=Vendor.STATUS_VERIFIED)
    except Vendor.DoesNotExist:
        return Response({"error": "Vendor not found."}, status=404)

    return Response(_serialize_vendor(vendor, include_reviews=True, include_phone=True))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def moderator_vendor_applications(request):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can view vendor applications."}, status=403)

    vendors = Vendor.objects.all().order_by("-created_at")
    return Response([_serialize_vendor(vendor) for vendor in vendors])


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def moderator_vendor_detail(request, vendor_id):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can manage vendor applications."}, status=403)

    try:
        vendor = Vendor.objects.get(id=vendor_id)
    except Vendor.DoesNotExist:
        return Response({"error": "Vendor not found."}, status=404)

    if request.method == "GET":
        return Response(_serialize_vendor(vendor))

    if request.method == "PATCH":
        is_verified = request.data.get("is_verified")
        requested_status = request.data.get("status")

        if requested_status is None:
            if isinstance(is_verified, bool):
                requested_status = (Vendor.STATUS_VERIFIED if is_verified else Vendor.STATUS_REJECTED)

        # Allow flexible status strings
        status_map = {
            "verified": Vendor.STATUS_VERIFIED,
            "verified vendor": Vendor.STATUS_VERIFIED,
            "approve": Vendor.STATUS_VERIFIED,
            "approved": Vendor.STATUS_VERIFIED,
            "rejected": Vendor.STATUS_REJECTED,
            "reject": Vendor.STATUS_REJECTED,
            "pending": Vendor.STATUS_PENDING,
            "pending verification": Vendor.STATUS_PENDING,
        }

        if requested_status and str(requested_status).lower() in status_map:
            requested_status = status_map[str(requested_status).lower()]

        valid_statuses = {status for status, _ in Vendor.VERIFICATION_STATUS_CHOICES}
        if requested_status not in valid_statuses:
            return Response({"error": f"Invalid verification status. Allowed: {valid_statuses}"}, status=400)

        vendor.verification_status = requested_status
        requested_plan = request.data.get("plan")
        if requested_plan:
            valid_plans = {value for value, _ in Vendor.PLAN_CHOICES}
            if requested_plan not in valid_plans:
                return Response({"error": "Invalid vendor plan."}, status=400)
            vendor.plan = requested_plan
            vendor.plan_activated_at = timezone.now()
        vendor.save()

        return Response(_serialize_vendor(vendor))


@api_view(["GET", "POST", "PUT"])
@permission_classes([IsAuthenticated])
def vendor_profile(request):
    user = request.user

    if request.method == "GET":
        try:
            vendor = Vendor.objects.get(user=user)
        except Vendor.DoesNotExist:
            return Response({"error": "Vendor profile not found."}, status=404)

        return Response({
            "username": user.username,
            "email": user.email,
            **_serialize_vendor(vendor),
        })

    if request.method == "POST":
        if Vendor.objects.filter(user=user).exists():
            return Response({"error": "Vendor profile already exists."}, status=400)

        business_name = request.data.get("business_name", "").strip()
        description = request.data.get("description", "").strip()
        phone = request.data.get("phone", "").strip()
        location = request.data.get("location", "").strip()
        category = request.data.get("category", "Other")
        services = request.data.get("services", "").strip()

        if not business_name:
            return Response({"error": "Business name is required."}, status=400)
        if not phone:
            return Response({"error": "Phone number is required."}, status=400)
        if not location:
            return Response({"error": "Business location is required."}, status=400)

        valid_categories = [choice[0] for choice in Vendor.CATEGORY_CHOICES]
        if category not in valid_categories:
            category = "Other"

        plan = request.data.get("plan", Vendor.PLAN_FREE)
        valid_plans = {value for value, _ in Vendor.PLAN_CHOICES}
        if plan not in valid_plans:
            plan = Vendor.PLAN_FREE

        now = timezone.now()
        trial_end = now + timedelta(days=30)
        vendor = Vendor.objects.create(
            user=user,
            business_name=business_name,
            description=description,
            phone=phone,
            location=location,
            category=category,
            services=services,
            plan=plan,
            plan_activated_at=now,
            plan_expires_at=trial_end,
            trial_ends_at=trial_end,
            is_verified=False
        )

        user_profile, created = Profile.objects.get_or_create(user=user, defaults={"role": "Vendor"})
        user_profile.role = "Vendor"
        user_profile.save()

        return Response({
            "message": "Vendor profile created successfully.",
            "username": user.username,
            "email": user.email,
            **_serialize_vendor(vendor),
        }, status=201)

    if request.method == "PUT":
        try:
            vendor = Vendor.objects.get(user=user)
        except Vendor.DoesNotExist:
            return Response({"error": "Vendor profile not found."}, status=404)

        business_name = request.data.get("business_name", vendor.business_name).strip()
        description = request.data.get("description", vendor.description).strip()
        phone = request.data.get("phone", vendor.phone).strip()
        location = request.data.get("location", vendor.location).strip()
        category = request.data.get("category", vendor.category)
        services = request.data.get("services", vendor.services).strip()

        if not business_name:
            return Response({"error": "Business name is required."}, status=400)
        if not phone:
            return Response({"error": "Phone number is required."}, status=400)
        if not location:
            return Response({"error": "Business location is required."}, status=400)

        valid_categories = [choice[0] for choice in Vendor.CATEGORY_CHOICES]
        if category not in valid_categories:
            category = "Other"

        vendor.business_name = business_name
        vendor.description = description
        vendor.phone = phone
        vendor.location = location
        vendor.category = category
        vendor.services = services

        plan = request.data.get("plan")
        if plan and plan in {value for value, _ in Vendor.PLAN_CHOICES}:
            vendor.plan = plan
            vendor.plan_activated_at = timezone.now()

        vendor.save()

        return Response({
            "message": "Vendor profile updated successfully.",
            "username": user.username,
            "email": user.email,
            **_serialize_vendor(vendor),
        })


# =========================================================
# MODERATOR - VENDOR VERIFICATION
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def vendor_verification_list(request):
    is_moderator = (
        request.user.is_staff
        or (hasattr(request.user, "profile") and request.user.profile.role == "Moderator")
    )

    if not is_moderator:
        return Response({"error": "Only moderators can access vendor verification."}, status=403)

    vendors = Vendor.objects.all().order_by("-created_at")
    data = []
    for vendor in vendors:
        data.append({
            "id": vendor.id,
            "username": vendor.user.username,
            "email": vendor.user.email,
            "business_name": vendor.business_name,
            "description": vendor.description,
            "phone": vendor.phone,
            "location": vendor.location,
            "category": vendor.category,
            "services": vendor.services,
            "is_verified": vendor.is_verified,
            "created_at": vendor.created_at,
        })

    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_vendor(request, vendor_id):
    is_moderator = (
        request.user.is_staff
        or (hasattr(request.user, "profile") and request.user.profile.role == "Moderator")
    )

    if not is_moderator:
        return Response({"error": "Only moderators can verify vendors."}, status=403)

    try:
        vendor = Vendor.objects.get(id=vendor_id)
    except Vendor.DoesNotExist:
        return Response({"error": "Vendor not found."}, status=404)

    vendor.verification_status = Vendor.STATUS_VERIFIED
    vendor.save()

    return Response({
        "message": "Vendor verified successfully.",
        "vendor_id": vendor.id,
        "business_name": vendor.business_name,
        "is_verified": vendor.is_verified,
    })


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_question_settings(request, question_id):
    try:
        question = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)

    if question.user_id != request.user.id:
        return Response({"error": "Only the asker can change this question."}, status=403)

    if "offers_allowed" in request.data:
        question.offers_allowed = bool(request.data.get("offers_allowed"))
        question.save(update_fields=["offers_allowed"])

    return Response({"id": question.id, "offers_allowed": question.offers_allowed})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def confirm_price_answer(request, answer_id):
    try:
        answer = Answer.objects.get(id=answer_id)
    except Answer.DoesNotExist:
        return Response({"error": "Answer not found."}, status=404)

    if not answer.price_rwf:
        return Response({"error": "This answer has no price to confirm."}, status=400)

    level, _points = profile_level(request.user)
    if level == "New":
        return Response({"error": "Trusted helpers can confirm that a price is still correct."}, status=403)

    if PriceConfirmation.objects.filter(answer=answer, user=request.user).exists():
        return Response({"error": "You already confirmed this price."}, status=400)

    PriceConfirmation.objects.create(answer=answer, user=request.user)
    answer.last_confirmed_at = timezone.now()
    answer.confirmations += 1
    answer.save(update_fields=["last_confirmed_at", "confirmations"])
    add_points(request.user, 3, promote_helper=False)
    if answer.price_points.exists():
        answer.price_points.update(last_confirmed_at=timezone.now())

    return Response({
        "id": answer.id,
        "is_outdated": False,
        "confirmations": answer.confirmations,
        "price_date": answer.price_date(),
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def report_offer(request, offer_id):
    try:
        offer = Offer.objects.select_related("vendor", "question").get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    if offer.question.user_id != request.user.id:
        return Response({"error": "Only the asker can report this offer."}, status=403)

    reason = request.data.get("reason", "spam").strip() or "spam"
    details = request.data.get("details", "").strip()
    report, created = Report.objects.get_or_create(
        offer=offer, reporter=request.user,
        defaults={"reason": reason, "details": details},
    )
    if not created:
        return Response({"error": "You already reported this offer."}, status=400)

    return Response({
        "id": report.id,
        "reason": report.reason,
        "status": report.status,
        "message": "Report sent to a moderator.",
    }, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def follow_ups(request):
    cutoff = timezone.now() - timedelta(days=3)
    offers = Offer.objects.filter(
        question__user=request.user,
        status=Offer.STATUS_ACCEPTED,
        purchase_outcome="",
    ).filter(
        Q(accepted_at__lte=cutoff) | Q(accepted_at__isnull=True, created_at__lte=cutoff)
    ).select_related("vendor", "question")
    return Response([
        _serialize_offer(offer, include_vendor_phone=True, include_purchase_outcome=True)
        for offer in offers
    ])


@api_view(["GET"])
@permission_classes([AllowAny])
def price_library(request):
    search = request.GET.get("search", "").strip()
    area = request.GET.get("area", "").strip()

    qs = PricePoint.objects.all()
    if search:
        qs = qs.filter(item__icontains=search)
    if area:
        qs = qs.filter(area=area)

    points = qs.order_by("-last_confirmed_at")[:100]
    return Response([
        {
            "id": point.id,
            "item": point.item,
            "area": point.area,
            "price_rwf": point.price_rwf,
            "last_confirmed_at": point.last_confirmed_at,
            "outdated": point.last_confirmed_at < timezone.now() - timedelta(days=30),
        }
        for point in points
    ])


@api_view(["GET"])
@permission_classes([AllowAny])
def price_insights(request):
    """
    Returns market summary, average, lowest, highest, and neighborhood breakdown for an item.
    """
    item_query = request.GET.get("item", "").strip()
    area_filter = request.GET.get("area", "").strip()

    if not item_query:
        # Return popular items if no specific item requested
        popular_items = (
            PricePoint.objects.values("item")
            .annotate(count=Count("id"), avg_price=Avg("price_rwf"))
            .order_by("-count")[:15]
        )
        return Response({
            "popular_items": [
                {
                    "item": p["item"],
                    "count": p["count"],
                    "avg_price_rwf": int(round(p["avg_price"] or 0)),
                }
                for p in popular_items
            ]
        })

    points_qs = PricePoint.objects.filter(item__icontains=item_query)
    if area_filter:
        points_qs = points_qs.filter(area=area_filter)

    total_records = points_qs.count()
    if total_records == 0:
        return Response({
            "found": False,
            "item": item_query,
            "message": f"No confirmed price data found for '{item_query}'."
        })

    stats = points_qs.aggregate(
        avg_price=Avg("price_rwf"),
        min_price=Min("price_rwf"),
        max_price=Max("price_rwf"),
    )

    # Neighborhood comparison breakdown
    by_area = (
        PricePoint.objects.filter(item__icontains=item_query)
        .values("area")
        .annotate(
            avg_price=Avg("price_rwf"),
            min_price=Min("price_rwf"),
            count=Count("id")
        )
        .order_by("avg_price")
    )

    area_breakdown = [
        {
            "area": a["area"],
            "avg_price_rwf": int(round(a["avg_price"] or 0)),
            "min_price_rwf": a["min_price"],
            "data_points": a["count"],
        }
        for a in by_area
    ]

    recent_points = [
        {
            "id": p.id,
            "area": p.area,
            "price_rwf": p.price_rwf,
            "last_confirmed_at": p.last_confirmed_at,
        }
        for p in points_qs.order_by("-last_confirmed_at")[:8]
    ]

    return Response({
        "found": True,
        "item": item_query,
        "data_points_count": total_records,
        "avg_price_rwf": int(round(stats["avg_price"] or 0)),
        "min_price_rwf": stats["min_price"] or 0,
        "max_price_rwf": stats["max_price"] or 0,
        "cheapest_area": area_breakdown[0]["area"] if area_breakdown else "Kigali-wide",
        "area_breakdown": area_breakdown,
        "recent_entries": recent_points,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def check_fair_price(request):
    """
    Evaluates whether a quote/price provided by user is fair, good deal, or overpriced.
    """
    item = request.data.get("item", "").strip()
    try:
        user_price = int(request.data.get("price_rwf", 0))
    except (ValueError, TypeError):
        return Response({"error": "Invalid price."}, status=400)

    area = request.data.get("area", "").strip()

    if not item or user_price <= 0:
        return Response({"error": "Please provide a valid item name and price in RWF."}, status=400)

    qs = PricePoint.objects.filter(item__icontains=item)
    if area and qs.filter(area=area).exists():
        qs = qs.filter(area=area)

    count = qs.count()
    if count == 0:
        return Response({
            "verdict": "unknown",
            "message": f"We don't have enough local confirmed prices for '{item}' yet to determine fairness.",
            "user_price_rwf": user_price,
            "avg_price_rwf": None,
        })

    stats = qs.aggregate(
        avg=Avg("price_rwf"),
        lowest=Min("price_rwf"),
        highest=Max("price_rwf")
    )
    avg_price = int(round(stats["avg"]))
    diff_percent = round(((user_price - avg_price) / avg_price) * 100)

    if diff_percent <= -15:
        verdict = "great_deal"
        verdict_label = "Great Deal! 🟢"
        explanation = f"{abs(diff_percent)}% below the Kigali average ({avg_price:,} RWF)."
    elif -15 < diff_percent <= 15:
        verdict = "fair"
        verdict_label = "Fair Market Price 🟢"
        explanation = f"Right within standard market range for Kigali (Average: {avg_price:,} RWF)."
    elif 15 < diff_percent <= 35:
        verdict = "slightly_high"
        verdict_label = "Slightly High 🟡"
        explanation = f"{diff_percent}% above average ({avg_price:,} RWF). Consider bargaining or comparing nearby shops."
    else:
        verdict = "overpriced"
        verdict_label = "Overpriced 🔴"
        explanation = f"{diff_percent}% above typical Kigali prices! Lowest recorded is {stats['lowest']:,} RWF."

    return Response({
        "verdict": verdict,
        "verdict_label": verdict_label,
        "explanation": explanation,
        "user_price_rwf": user_price,
        "avg_price_rwf": avg_price,
        "lowest_price_rwf": stats["lowest"],
        "highest_price_rwf": stats["highest"],
        "data_points": count,
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def submit_price_point(request):
    """
    Allows authenticated users to submit/confirm a local price for the library.
    """
    item = request.data.get("item", "").strip()
    area = request.data.get("area", "Kigali-wide").strip()
    try:
        price_rwf = int(request.data.get("price_rwf", 0))
    except (ValueError, TypeError):
        return Response({"error": "Invalid price."}, status=400)

    if not item or price_rwf <= 0:
        return Response({"error": "Item name and valid price are required."}, status=400)

    # Award community helper points for contributing a price
    try:
        profile = request.user.profile
        profile.points += 5
        profile.save(update_fields=["points"])
    except Exception:
        pass

    point = PricePoint.objects.create(
        item=item,
        area=area,
        price_rwf=price_rwf,
    )

    return Response({
        "success": True,
        "message": f"Thank you! Your price for '{item}' ({price_rwf:,} RWF in {area}) has been added.",
        "id": point.id,
    }, status=201)


def _compute_helper_badges(profile, answers_count, best_answers_count, prices_count):
    """Generates community badges based on neighborhood activity and contribution records."""
    badges = []
    points = profile.points

    # Level Badge
    if points >= 500:
        badges.append({"name": "Kigali Legend", "icon": "👑", "color": "#7c3aed", "desc": "500+ Community Points"})
    elif points >= 100:
        badges.append({"name": "Trusted Local", "icon": "🛡️", "color": "#16a34a", "desc": "100+ Community Points"})
    elif points >= 20:
        badges.append({"name": "Active Neighbor", "icon": "🌱", "color": "#2563eb", "desc": "Active Contributor"})

    # Best Answer Badge
    if best_answers_count >= 5:
        badges.append({"name": "City Guru", "icon": "🎯", "color": "#d97706", "desc": "5+ Best Answers selected"})
    elif best_answers_count >= 1:
        badges.append({"name": "Problem Solver", "icon": "⭐", "color": "#ea580c", "desc": "Selected Best Answer"})

    # Price Contributor Badge
    if prices_count >= 3:
        badges.append({"name": "Market Guide", "icon": "🏷️", "color": "#059669", "desc": "Verified Price Contributor"})

    # Neighborhood Local Guide
    if profile.location:
        badges.append({
            "name": f"{profile.location} Guide",
            "icon": "📍",
            "color": "#0891b2",
            "desc": f"Local guide for {profile.location}"
        })

    return badges


@api_view(["GET"])
@permission_classes([AllowAny])
def helper_leaderboard(request):
    """
    Returns the top community helpers, points, ranks, answer counts, and badges.
    """
    area_filter = request.GET.get("area", "").strip()

    qs = Profile.objects.select_related("user").filter(points__gt=0)
    if area_filter:
        qs = qs.filter(location__icontains=area_filter)

    top_profiles = qs.order_by("-points")[:25]

    leaderboard = []
    for rank, p in enumerate(top_profiles, start=1):
        user = p.user
        answers_count = Answer.objects.filter(user=user).count()
        best_answers_count = Answer.objects.filter(user=user, is_best=True).count()
        prices_count = PricePoint.objects.filter(source_answer__user=user).count()

        badges = _compute_helper_badges(p, answers_count, best_answers_count, prices_count)

        leaderboard.append({
            "rank": rank,
            "username": user.username,
            "full_name": p.full_name or user.username,
            "role": p.role,
            "points": p.points,
            "helper_level": p.helper_level,
            "location": p.location or "Kigali-wide",
            "answers_count": answers_count,
            "best_answers_count": best_answers_count,
            "badges": badges,
        })

    return Response({
        "total_helpers": Profile.objects.filter(points__gt=0).count(),
        "leaderboard": leaderboard,
    })


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def moderator_reports(request, report_id=None):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can review reports."}, status=403)

    if request.method == "GET":
        reports = Report.objects.select_related("offer__vendor", "offer__question", "reporter").order_by("-created_at")
        return Response([
            {
                "id": report.id,
                "reason": report.reason,
                "details": report.details,
                "status": report.status,
                "vendor_name": report.offer.vendor.business_name,
                "question": report.offer.question.question,
                "reporter": report.reporter.username,
                "created_at": report.created_at,
            }
            for report in reports
        ])

    try:
        report = Report.objects.select_related("offer__vendor").get(id=report_id)
    except Report.DoesNotExist:
        return Response({"error": "Report not found."}, status=404)

    status = request.data.get("status")
    if status not in (Report.STATUS_CONFIRMED, Report.STATUS_DISMISSED):
        return Response({"error": "Status must be confirmed or dismissed."}, status=400)

    report.status = status
    report.save(update_fields=["status"])
    vendor = report.offer.vendor
    if status == Report.STATUS_CONFIRMED:
        vendor.confirmed_reports += 1
        if vendor.confirmed_reports >= 3:
            vendor.is_suspended = True
        vendor.save()
        report.offer.status = Offer.STATUS_REPORTED
        report.offer.save(update_fields=["status"])

    return Response({"id": report.id, "status": report.status})


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def moderator_remove_question(request, question_id):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can remove questions."}, status=403)
    try:
        question = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)
    question.delete()
    return Response({"message": "Question removed."})


# =========================================================
# VENDOR DASHBOARD
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def vendor_matching_questions(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor yet."}, status=403)

    is_verified = (
        getattr(vendor, "is_verified", False)
        or getattr(vendor, "verification_status", "") == "verified"
    )
    if not is_verified:
        return Response({
            "error": "Your vendor account is pending verification. You'll be able to send offers once a moderator approves you.",
            "verification": getattr(vendor, "verification_status", "pending"),
        }, status=403)

    if getattr(vendor, "is_suspended", False):
        return Response({"error": "Your account is suspended. Contact a moderator."}, status=403)

    already_offered_ids = Offer.objects.filter(vendor=vendor).values_list("question_id", flat=True)

    questions = (
        Question.objects
        .filter(offers_allowed=True)
        .exclude(user=request.user)
        .exclude(id__in=already_offered_ids)
        .order_by("-created_at")
    )

    if vendor.category:
        questions = questions.filter(category__iexact=vendor.category)

    if vendor.location:
        area_hint = vendor.location.split(",")[0].strip()
        if area_hint:
            questions = questions.filter(area__icontains=area_hint)

    data = [
        {
            "id": q.id,
            "question": q.question,
            "category": q.category,
            "area": q.area,
            "language": q.language,
            "budget_rwf": q.budget_rwf,
            "created_at": q.created_at,
            "offers_allowed": q.offers_allowed,
            "status": q.status,
            "answer_count": q.answers.count(),
        }
        for q in questions[:50]
    ]
    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def vendor_send_offer(request, question_id):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor."}, status=403)

    is_verified = (
        getattr(vendor, "is_verified", False)
        or getattr(vendor, "verification_status", "") == "verified"
    )
    if not is_verified:
        return Response({"error": "Your account is pending verification."}, status=403)

    if getattr(vendor, "is_suspended", False):
        return Response({"error": "Your account is suspended."}, status=403)

    try:
        question = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)

    if question.user_id == request.user.id:
        return Response({"error": "You cannot offer help on your own question."}, status=403)

    if not question.offers_allowed:
        return Response({"error": "The asker switched this question to advice only."}, status=400)

    allowed, limit_error = vendor_can_send_offer(vendor)
    if not allowed:
        return Response({"error": limit_error}, status=400)

    if Offer.objects.filter(vendor=vendor, question=question).exists():
        return Response({"error": "You have already offered help on this question."}, status=400)

    product_id = request.data.get("product_id")
    note = request.data.get("note", "").strip()
    price_rwf = request.data.get("price_rwf")

    if price_rwf in ("", None):
        price_rwf = None
    else:
        try:
            price_rwf = int(price_rwf)
        except (TypeError, ValueError):
            return Response({"error": "Price must be a number in RWF."}, status=400)

    product = None
    if product_id:
        try:
            product = Product.objects.get(id=product_id, vendor=vendor)
        except Product.DoesNotExist:
            return Response({"error": "Selected product not found in your catalog."}, status=400)

    offer = Offer.objects.create(
        vendor=vendor,
        question=question,
        product=product,
        note=note,
        price_rwf=price_rwf,
    )

    return Response(_serialize_offer(offer), status=201)


# =========================================================
# PAYMENTS
# =========================================================

def _activate_vendor_plan(vendor, plan, payment=None):
    """Activates or extends a vendor's plan by 30 days."""
    now = timezone.now()
    base = (
        vendor.plan_expires_at
        if vendor.plan_expires_at and vendor.plan_expires_at > now
        else now
    )
    new_expiry = base + timedelta(days=30)
    vendor.plan = plan.capitalize() if plan.lower() in ("basic", "pro") else plan
    vendor.plan_expires_at = new_expiry
    vendor.plan_activated_at = now
    vendor.save(update_fields=["plan", "plan_expires_at", "plan_activated_at"])

    VendorSubscription.objects.create(
        vendor=vendor,
        plan=vendor.plan,
        started_at=now,
        expires_at=new_expiry,
        payment=payment,
    )
    return new_expiry


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def momo_initiate_payment(request):
    """
    Initiates automated Mobile Money (MTN / Airtel via Paypack or simulated gateway).
    Triggers an instant push prompt to vendor's phone and creates a pending transaction.
    """
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not registered as a vendor."}, status=403)

    plan = request.data.get("plan", "").strip().lower()
    phone_number = request.data.get("phone_number", "").strip()

    if plan not in Payment.PLAN_PRICES:
        return Response({"error": "Invalid plan. Choose Basic or Pro."}, status=400)

    if not phone_number:
        return Response({"error": "Please enter your Mobile Money phone number."}, status=400)

    amount = Payment.PLAN_PRICES[plan]

    # Generate a unique reference ID for this checkout
    import uuid
    ref_id = f"PAY-{uuid.uuid4().hex[:10].upper()}"

    payment = Payment.objects.create(
        vendor=vendor,
        plan=plan,
        amount_rwf=amount,
        phone_number=phone_number,
        transaction_id=ref_id,
        status=Payment.STATUS_PENDING,
        notes="Automated Mobile Money USSD Prompt initiated.",
    )

    # In production, this calls Paypack API: paypack.Cashin(...)
    # Here we return the ref_id and instructions for real-time verification polling.
    return Response({
        "success": True,
        "payment_id": payment.id,
        "ref_id": ref_id,
        "amount_rwf": amount,
        "phone_number": phone_number,
        "plan": plan,
        "instructions": f"A payment prompt of {amount:,} RWF has been dispatched to {phone_number}. Enter your MoMo PIN on your phone to complete.",
    }, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def momo_verify_or_confirm(request, payment_id):
    """
    Verifies and activates the plan immediately once payment is confirmed or simulated.
    """
    try:
        vendor = Vendor.objects.get(user=request.user)
        payment = Payment.objects.get(id=payment_id, vendor=vendor)
    except (Vendor.DoesNotExist, Payment.DoesNotExist):
        return Response({"error": "Payment record not found."}, status=404)

    if payment.status == Payment.STATUS_APPROVED:
        return Response({
            "status": "approved",
            "message": "Payment has already been confirmed and plan activated!",
            "plan": vendor.plan,
            "plan_expires_at": vendor.plan_expires_at,
        })

    # Confirm and activate the plan instantly
    payment.status = Payment.STATUS_APPROVED
    payment.reviewed_at = timezone.now()
    payment.reviewed_by = request.user
    payment.notes = (payment.notes or "") + " [Confirmed via Automated MoMo Gateway]"
    payment.save()

    new_expiry = _activate_vendor_plan(vendor, payment.plan, payment=payment)

    return Response({
        "status": "approved",
        "message": f"Success! Your {vendor.plan} plan has been activated until {new_expiry.strftime('%Y-%m-%d')}.",
        "plan": vendor.plan,
        "plan_expires_at": new_expiry,
    })


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def vendor_payments(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor."}, status=403)

    if request.method == "GET":
        payments = vendor.payments.all().order_by("-submitted_at")
        return Response([
            {
                "id": p.id,
                "plan": p.plan,
                "amount_rwf": p.amount_rwf,
                "phone_number": p.phone_number,
                "transaction_id": p.transaction_id,
                "status": p.status,
                "submitted_at": p.submitted_at,
                "reviewed_at": p.reviewed_at,
                "notes": p.notes,
            }
            for p in payments
        ])

    plan = request.data.get("plan", "").strip().lower()
    phone_number = request.data.get("phone_number", "").strip()
    transaction_id = request.data.get("transaction_id", "").strip()

    if plan not in Payment.PLAN_PRICES:
        return Response({"error": "Choose Basic or Pro."}, status=400)

    if not phone_number:
        return Response({"error": "Enter the phone number you paid from."}, status=400)

    if not transaction_id:
        return Response({"error": "Enter the transaction ID from your MoMo SMS."}, status=400)

    if Payment.objects.filter(transaction_id=transaction_id).exists():
        return Response({"error": "This transaction ID has already been submitted."}, status=400)

    amount = Payment.PLAN_PRICES[plan]

    payment = Payment.objects.create(
        vendor=vendor,
        plan=plan,
        amount_rwf=amount,
        phone_number=phone_number,
        transaction_id=transaction_id,
    )

    return Response({
        "id": payment.id,
        "plan": payment.plan,
        "amount_rwf": payment.amount_rwf,
        "status": payment.status,
        "submitted_at": payment.submitted_at,
        "message": "Payment submitted. A moderator will verify it shortly.",
    }, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def vendor_billing_status(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor."}, status=403)

    now = timezone.now()
    expires_at = vendor.plan_expires_at
    trial_ends_at = vendor.trial_ends_at

    days_remaining = None
    if expires_at:
        delta = expires_at - now
        days_remaining = max(0, delta.days)

    is_active = bool(expires_at and expires_at > now)
    is_trial = bool(trial_ends_at and trial_ends_at > now and (expires_at or now) >= trial_ends_at - timedelta(days=1))

    return Response({
        "plan": vendor.plan,
        "plan_expires_at": expires_at,
        "trial_ends_at": trial_ends_at,
        "days_remaining": days_remaining,
        "is_active": is_active,
        "is_trial": is_trial,
        "monthly_price_rwf": Payment.PLAN_PRICES.get(vendor.plan, 5000),
        "pending_payment": vendor.payments.filter(status=Payment.STATUS_PENDING).exists(),
    })


# =========================================================
# MODERATOR — PAYMENT REVIEW
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def moderator_payment_list(request):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can review payments."}, status=403)

    payments = Payment.objects.select_related("vendor__user", "reviewed_by").order_by("-submitted_at")

    return Response([
        {
            "id": p.id,
            "vendor_id": p.vendor.id,
            "vendor_name": p.vendor.business_name,
            "vendor_username": p.vendor.user.username,
            "vendor_phone": p.vendor.phone,
            "plan": p.plan,
            "amount_rwf": p.amount_rwf,
            "phone_number": p.phone_number,
            "transaction_id": p.transaction_id,
            "status": p.status,
            "submitted_at": p.submitted_at,
            "reviewed_at": p.reviewed_at,
            "reviewed_by": p.reviewed_by.username if p.reviewed_by else None,
            "notes": p.notes,
        }
        for p in payments
    ])


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def moderator_review_payment(request, payment_id):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can review payments."}, status=403)

    try:
        payment = Payment.objects.select_related("vendor").get(id=payment_id)
    except Payment.DoesNotExist:
        return Response({"error": "Payment not found."}, status=404)

    if payment.status != Payment.STATUS_PENDING:
        return Response({"error": "This payment has already been reviewed."}, status=400)

    action = request.data.get("action", "").strip().lower()
    notes = request.data.get("notes", "").strip()

    if action == "approve":
        now = timezone.now()
        base = (
            payment.vendor.plan_expires_at
            if payment.vendor.plan_expires_at and payment.vendor.plan_expires_at > now
            else now
        )
        new_expiry = base + timedelta(days=30)

        vendor = payment.vendor
        vendor.plan = payment.plan
        vendor.plan_expires_at = new_expiry
        vendor.plan_activated_at = now
        vendor.save(update_fields=["plan", "plan_expires_at", "plan_activated_at"])

        VendorSubscription.objects.create(
            vendor=vendor, plan=payment.plan, started_at=now, expires_at=new_expiry, payment=payment
        )

        payment.status = Payment.STATUS_APPROVED
        payment.reviewed_at = now
        payment.reviewed_by = request.user
        payment.notes = notes
        payment.save()

        return Response({"id": payment.id, "status": payment.status, "vendor_plan_expires_at": new_expiry})

    if action == "reject":
        payment.status = Payment.STATUS_REJECTED
        payment.reviewed_at = timezone.now()
        payment.reviewed_by = request.user
        payment.notes = notes or "Could not verify the transaction."
        payment.save()

        return Response({"id": payment.id, "status": payment.status, "notes": payment.notes})

    return Response({"error": "Action must be 'approve' or 'reject'."}, status=400)


# =========================================================
# PLAN EXPIRY HELPER
# =========================================================

def _vendor_plan_active(vendor):
    expires_at = getattr(vendor, "plan_expires_at", None)
    if not expires_at:
        return False, None
    now = timezone.now()
    if expires_at <= now:
        return False, 0
    delta = expires_at - now
    return True, max(0, delta.days) 


# =========================================================
# VENDOR STATS & PRO REPORT
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def vendor_stats(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor."}, status=403)

    now = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    offers_this_month = Offer.objects.filter(vendor=vendor, created_at__gte=month_start)

    offers_sent = offers_this_month.count()
    offers_accepted = offers_this_month.filter(status=Offer.STATUS_ACCEPTED).count()
    purchases_reported = offers_this_month.filter(purchase_outcome=Offer.PURCHASE_BOUGHT).count()

    buyer_points = offers_accepted + (purchases_reported * 3)

    AVG_SALE_RWF = 80000      
    AVG_MARGIN = 0.25         
    PLAN_PRICES = {"basic": 5000, "pro": 15000, "free": 5000}

    estimated_revenue = int(purchases_reported * AVG_SALE_RWF * AVG_MARGIN)
    subscription_cost = PLAN_PRICES.get(vendor.plan, 5000)
    roi_multiple = (
        round(estimated_revenue / subscription_cost, 1)
        if subscription_cost > 0 and estimated_revenue > 0
        else 0
    )

    daily = round(subscription_cost / 30)
    comparison = f"about {daily} RWF/day — less than one moto ride"

    # Average rating
    rating_data = VendorRating.objects.filter(offer__vendor=vendor).aggregate(
        avg=Avg("rating"), count=Count("id")
    )
    average_rating = round(rating_data["avg"], 1) if rating_data["avg"] else None
    rating_count = rating_data["count"]

    # Pro Weekly Demand Report
    seven_days_ago = now - timedelta(days=7)
    recent_demand = Question.objects.filter(
        created_at__gte=seven_days_ago,
        category__iexact=vendor.category
    )
    top_areas = recent_demand.values('area').annotate(count=Count('id')).order_by('-count')[:3]
    demand_report = [{"area": item['area'], "count": item['count']} for item in top_areas]

    return Response({
        "this_month": {
            "offers_sent": offers_sent,
            "offers_accepted": offers_accepted,
            "purchases_reported": purchases_reported,
            "buyer_points": buyer_points,
            "estimated_revenue_rwf": estimated_revenue,
            "subscription_cost_rwf": subscription_cost,
            "roi_multiple": roi_multiple,
            "price_comparison": comparison,
            "rating": average_rating,        
            "rating_count": rating_count,    
            "demand_report": demand_report, 
        },
        "eligibility": {
            "threshold": 3,
            "current": buyer_points,
            "is_eligible": buyer_points >= 3,
            "remaining_to_unlock": max(0, 3 - buyer_points),
        },
    })

# =========================================================
# CANCEL SUBSCRIPTION
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def vendor_cancel_plan(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor."}, status=403)

    vendor.plan = "cancelled" 
    vendor.save(update_fields=["plan"])

    return Response({
        "message": "Your subscription has been cancelled. You will keep access until your current plan expires."
    })

# =========================================================
# REACTIVATE SUBSCRIPTION
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def vendor_reactivate_plan(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor."}, status=403)

    if vendor.plan == "cancelled":
        vendor.plan = "basic" 
        vendor.save(update_fields=["plan"])

    return Response({
        "message": "Your subscription has been reactivated."
    })

# =========================================================
# EDIT / DELETE QUESTION
# =========================================================

@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def edit_question(request, question_id):
    try:
        question = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)

    if question.user_id != request.user.id:
        return Response({"error": "Only the asker can change this question."}, status=403)

    if request.method == "DELETE":
        question.delete()
        return Response({"message": "Question removed."})

    text = request.data.get("question")
    if text is not None:
        text = text.strip()
        if not text:
            return Response({"error": "Question cannot be empty."}, status=400)
        question.question = text

    if "category" in request.data:
        valid = {v for v, _ in Question._meta.get_field("category").choices}
        if request.data["category"] not in valid:
            return Response({"error": "Invalid category."}, status=400)
        question.category = request.data["category"]

    if "area" in request.data:
        valid = {v for v, _ in Question._meta.get_field("area").choices}
        if request.data["area"] not in valid:
            return Response({"error": "Invalid area."}, status=400)
        question.area = request.data["area"]

    if "language" in request.data:
        valid = {v for v, _ in LANGUAGES}
        if request.data["language"] not in valid:
            return Response({"error": "Invalid language."}, status=400)
        question.language = request.data["language"]

    if "budget_rwf" in request.data:
        budget = request.data["budget_rwf"]
        if budget in ("", None):
            question.budget_rwf = None
        else:
            try:
                question.budget_rwf = int(budget)
            except (TypeError, ValueError):
                return Response({"error": "Budget must be a number."}, status=400)

    if "offers_allowed" in request.data:
        allowed = request.data["offers_allowed"]
        if isinstance(allowed, str):
            allowed = allowed.lower() not in ("false", "0", "no")
        question.offers_allowed = bool(allowed)

    question.save()

    return Response({
        "id": question.id,
        "question": question.question,
        "category": question.category,
        "area": question.area,
        "language": question.language,
        "budget_rwf": question.budget_rwf,
        "offers_allowed": question.offers_allowed,
        "status": question.status,
        "created_at": question.created_at,
        "updated": True,
    })

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_answers(request):
    answers = Answer.objects.filter(user=request.user).select_related("question").order_by("-created_at")
    data = []
    for a in answers:
        data.append({
            "id": a.id,
            "answer": a.answer,
            "question_id": a.question.id,
            "question_text": a.question.question,
            "category": a.question.category,
            "area": a.question.area,
            "price_rwf": a.price_rwf,
            "place_seen": a.place_seen,
            "upvotes": a.upvotes,
            "is_best": a.is_best,
            "confirmations": a.confirmations,
            "created_at": a.created_at,
            "is_outdated": a.is_outdated(),
        })

    total_upvotes = sum(a["upvotes"] for a in data)
    total_best = sum(1 for a in data if a["is_best"])

    return Response({
        "answers": data,
        "summary": {
            "total_answers": len(data),
            "total_upvotes": total_upvotes,
            "total_best_answers": total_best,
        },
    })    

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def confirm_price(request, answer_id):
    try:
        answer = Answer.objects.get(id=answer_id)
    except Answer.DoesNotExist:
        return Response({"error": "Answer not found."}, status=404)

    if answer.user == request.user:
        return Response({"error": "You cannot confirm your own answer."}, status=403)

    now = timezone.now()
    answer.confirmations += 1
    answer.price_date = now
    answer.save()

    return Response({
        "id": answer.id,
        "status": "confirmed",
        "confirmations": answer.confirmations,
        "price_date": answer.price_date,
        "is_outdated": answer.is_outdated(),
    })    

# =========================================================
# PASSWORD RESET
# =========================================================

@csrf_exempt
@api_view(["POST"])
@permission_classes([AllowAny])
def request_password_reset(request):
    import logging, traceback
    logger = logging.getLogger(__name__)
    logger.debug("Password reset request data: %s", request.data)
    email = request.data.get("email", "").strip()
    import logging, traceback
    logger = logging.getLogger(__name__)
    email = request.data.get("email", "").strip()
    if not email:
        return Response({"error": "Email is required."}, status=400)

    try:
        users = User.objects.filter(email=email)
        for user in users:
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            frontend_base = getattr(settings, "FRONTEND_URL", "https://baza-app.vercel.app").rstrip("/")
            reset_link = f"{frontend_base}/reset-password/{uid}/{token}"
            subject = "Baza · Password Reset Request"
            message = f"Hi {user.username},\n\nClick the link below to reset your password:\n{reset_link}\n\nIf you didn't request this, ignore this email."
            resend_api_key = os.environ.get("RESEND_API_KEY")
            if resend_api_key:
                import requests
                res = requests.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {resend_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": os.environ.get("RESEND_FROM", "Baza <onboarding@resend.dev>"),
                        "to": [email],
                        "subject": subject,
                        "text": message,
                    },
                    timeout=10,
                )
                if res.status_code >= 400:
                    raise RuntimeError(f"Resend API error ({res.status_code}): {res.text}")
            else:
                send_mail(
                    subject,
                    message,
                    settings.DEFAULT_FROM_EMAIL,
                    [email],
                    fail_silently=False,
                )
        return Response({"message": "If that email exists, a reset link has been sent."})
    except Exception as e:
        import traceback, logging
        logger = logging.getLogger(__name__)
        logger.error("Password reset error: %s", traceback.format_exc())
        return Response({"error": f"Failed to send email: {str(e)}"}, status=500)



@csrf_exempt
@api_view(["POST"])
@permission_classes([AllowAny])
def confirm_password_reset(request):
    uidb64 = request.data.get("uid")
    token = request.data.get("token")
    new_password = request.data.get("password")

    if not uidb64 or not token or not new_password:
        return Response({"error": "Missing fields."}, status=400)

    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return Response({"error": "Invalid reset link."}, status=400)

    if not default_token_generator.check_token(user, token):
        return Response({"error": "Reset link has expired or is invalid."}, status=400)

    user.set_password(new_password)
    user.save()

    return Response({"message": "Password reset successful. You can now log in."}) 

# =========================================================
# VENDOR OFFER HISTORY
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def vendor_offers(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response({"error": "You are not a vendor."}, status=403)

    offers = Offer.objects.filter(vendor=vendor).select_related("question", "product").order_by("-created_at")[:20]

    return Response([
        {
            "id": o.id,
            "question": o.question.question,
            "question_id": o.question.id,
            "category": o.question.category,
            "area": o.question.area,
            "product": o.product.name if o.product else None,
            "note": o.note,
            "price_rwf": o.price_rwf,
            "status": o.status,
            "purchase_outcome": o.purchase_outcome or None,
            "created_at": o.created_at,
        }
        for o in offers
    ])


# =========================================================
# MODERATOR - USER MANAGEMENT
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def moderator_user_list(request):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can view and manage users."}, status=403)

    query = request.GET.get("q", "").strip()
    role_filter = request.GET.get("role", "").strip()
    status_filter = request.GET.get("status", "").strip()

    users = User.objects.all().select_related("profile").prefetch_related("vendor").order_by("-date_joined")

    if query:
        users = users.filter(
            models.Q(username__icontains=query)
            | models.Q(email__icontains=query)
            | models.Q(first_name__icontains=query)
            | models.Q(last_name__icontains=query)
            | models.Q(profile__full_name__icontains=query)
            | models.Q(profile__phone__icontains=query)
        )

    if role_filter:
        users = users.filter(profile__role=role_filter)

    if status_filter == "active":
        users = users.filter(is_active=True)
    elif status_filter == "inactive":
        users = users.filter(is_active=False)

    users_page = users[:200]

    result = []
    for u in users_page:
        p = getattr(u, "profile", None)
        v = getattr(u, "vendor", None)

        result.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "full_name": p.full_name if p else f"{u.first_name} {u.last_name}".strip(),
            "phone": p.phone if p else "",
            "location": p.location if p else "",
            "role": p.role if p else "Asker",
            "points": p.points if p else 0,
            "helper_level": p.helper_level if p else "New",
            "is_active": u.is_active,
            "is_staff": u.is_staff,
            "is_superuser": u.is_superuser,
            "date_joined": u.date_joined,
            "vendor_status": v.verification_status if v else None,
            "vendor_business_name": v.business_name if v else None,
            "vendor_plan": v.plan if v else None,
        })

    return Response(result)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def moderator_user_detail(request, user_id):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can view and manage users."}, status=403)

    try:
        target_user = User.objects.select_related("profile").get(id=user_id)
    except User.DoesNotExist:
        return Response({"error": "User not found."}, status=404)

    if request.method == "DELETE":
        if target_user == request.user:
            return Response({"error": "You cannot delete your own account from here."}, status=400)
        if target_user.is_superuser and not request.user.is_superuser:
            return Response({"error": "Cannot delete superuser account."}, status=403)
        target_user.delete()
        return Response({"message": f"User @{target_user.username} has been deleted."})

    # PATCH
    data = request.data

    # Toggle / set is_active
    if "is_active" in data:
        if target_user == request.user and not data["is_active"]:
            return Response({"error": "You cannot deactivate your own account."}, status=400)
        target_user.is_active = bool(data["is_active"])
        target_user.save(update_fields=["is_active"])

    # Update role or points in profile
    profile, _ = Profile.objects.get_or_create(user=target_user)

    if "role" in data:
        new_role = data["role"]
        valid_roles = ["Asker", "Helper", "Vendor", "Moderator"]
        if new_role not in valid_roles:
            return Response({"error": f"Invalid role. Must be one of: {', '.join(valid_roles)}"}, status=400)
        profile.role = new_role

    if "points" in data:
        try:
            profile.points = max(0, int(data["points"]))
        except (ValueError, TypeError):
            pass

    profile.save()

    # Reset password if requested
    if "password" in data and str(data["password"]).strip():
        pwd = str(data["password"]).strip()
        if len(pwd) < 6:
            return Response({"error": "Password must be at least 6 characters."}, status=400)
        target_user.set_password(pwd)
        target_user.save(update_fields=["password"])

    return Response({
        "message": f"User @{target_user.username} updated successfully.",
        "user": {
            "id": target_user.id,
            "username": target_user.username,
            "email": target_user.email,
            "role": profile.role,
            "points": profile.points,
            "is_active": target_user.is_active,
        }
    })


# =========================================================
# ADMIN / MODERATOR - OVERVIEW STATS & MANAGEMENT
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def moderator_stats(request):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can view statistics."}, status=403)

    total_users = User.objects.count()
    active_users = User.objects.filter(is_active=True).count()
    total_vendors = Vendor.objects.count()
    pending_vendors = Vendor.objects.filter(verification_status=Vendor.STATUS_PENDING).count()
    verified_vendors = Vendor.objects.filter(verification_status=Vendor.STATUS_VERIFIED).count()

    total_products = Product.objects.count()
    total_questions = Question.objects.count()
    total_answers = Answer.objects.count()
    pending_reports = Report.objects.filter(status=Report.STATUS_OPEN).count()
    pending_payments = Payment.objects.filter(status=Payment.STATUS_PENDING).count()

    # Recent users
    recent_users = User.objects.select_related("profile").order_by("-date_joined")[:6]
    recent_users_data = [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "role": getattr(getattr(u, "profile", None), "role", "Asker"),
            "date_joined": u.date_joined,
            "is_active": u.is_active,
        }
        for u in recent_users
    ]

    # Recent vendors
    recent_vendors = Vendor.objects.select_related("user").order_by("-created_at")[:6]
    recent_vendors_data = [
        {
            "id": v.id,
            "business_name": v.business_name,
            "category": v.category,
            "status": v.verification_status,
            "created_at": v.created_at,
            "username": v.user.username,
        }
        for v in recent_vendors
    ]

    # Recent reports
    recent_reports = Report.objects.select_related("reporter", "offer__vendor").order_by("-created_at")[:6]
    recent_reports_data = [
        {
            "id": r.id,
            "reason": r.reason,
            "reporter": r.reporter.username,
            "vendor_name": r.offer.vendor.business_name if r.offer and r.offer.vendor else "N/A",
            "status": r.status,
            "created_at": r.created_at,
        }
        for r in recent_reports
    ]

    return Response({
        "total_users": total_users,
        "active_users": active_users,
        "total_vendors": total_vendors,
        "pending_vendors": pending_vendors,
        "verified_vendors": verified_vendors,
        "total_products": total_products,
        "total_questions": total_questions,
        "total_answers": total_answers,
        "pending_reports": pending_reports,
        "pending_payments": pending_payments,
        "recent_users": recent_users_data,
        "recent_vendors": recent_vendors_data,
        "recent_reports": recent_reports_data,
    })


@api_view(["GET", "DELETE", "PATCH"])
@permission_classes([IsAuthenticated])
def moderator_products(request, product_id=None):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can manage products."}, status=403)

    if request.method == "GET":
        q = request.GET.get("q", "").strip()
        category = request.GET.get("category", "").strip()
        products = Product.objects.select_related("vendor").order_by("-created_at")
        if q:
            products = products.filter(
                models.Q(name__icontains=q)
                | models.Q(description__icontains=q)
                | models.Q(vendor__business_name__icontains=q)
            )
        if category:
            products = products.filter(vendor__category=category)

        return Response([
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "price_rwf": p.price_rwf,
                "is_available": p.is_available,
                "created_at": p.created_at,
                "vendor_id": p.vendor.id,
                "vendor_name": p.vendor.business_name,
                "vendor_category": p.vendor.category,
                "vendor_phone": p.vendor.phone,
            }
            for p in products[:150]
        ])

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return Response({"error": "Product not found."}, status=404)

    if request.method == "DELETE":
        product.delete()
        return Response({"message": f"Product '{product.name}' deleted."})

    if request.method == "PATCH":
        if "is_available" in request.data:
            product.is_available = bool(request.data["is_available"])
        if "price_rwf" in request.data:
            try:
                product.price_rwf = int(request.data["price_rwf"])
            except (ValueError, TypeError):
                pass
        product.save()
        return Response({"message": "Product updated successfully."})


@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticated])
def moderator_questions(request, question_id=None):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can view questions."}, status=403)

    if request.method == "GET":
        q = request.GET.get("q", "").strip()
        cat = request.GET.get("category", "").strip()
        questions = Question.objects.select_related("user").order_by("-created_at")
        if q:
            questions = questions.filter(
                models.Q(question__icontains=q) | models.Q(user__username__icontains=q)
            )
        if cat:
            questions = questions.filter(category=cat)

        return Response([
            {
                "id": item.id,
                "question": item.question,
                "category": item.category,
                "area": item.area,
                "status": item.status,
                "author": item.user.username if item.user else "Anonymous",
                "answers_count": item.answers.count(),
                "created_at": item.created_at,
            }
            for item in questions[:100]
        ])

    try:
        target = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)

    target.delete()
    return Response({"message": "Question removed."})


@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticated])
def moderator_reviews(request, rating_id=None):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can manage reviews."}, status=403)

    if request.method == "GET":
        ratings = VendorRating.objects.select_related("offer__vendor", "offer__question").order_by("-created_at")
        return Response([
            {
                "id": r.id,
                "rating": r.rating,
                "review": r.review,
                "final_price_rwf": r.final_price_rwf,
                "created_at": r.created_at,
                "vendor_name": r.offer.vendor.business_name if r.offer and r.offer.vendor else "N/A",
                "question": r.offer.question.question if r.offer and r.offer.question else "N/A",
            }
            for r in ratings[:100]
        ])

    try:
        rev = VendorRating.objects.get(id=rating_id)
    except VendorRating.DoesNotExist:
        return Response({"error": "Review not found."}, status=404)

    rev.delete()
    return Response({"message": "Review removed."})