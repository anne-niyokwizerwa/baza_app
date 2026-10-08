from datetime import timedelta

from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Avg, Count, Q
from django.utils import timezone

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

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
        return Response(
            {"error": "Username is required."},
            status=400
        )

    if not email:
        return Response(
            {"error": "Email is required."},
            status=400
        )

    if not password:
        return Response(
            {"error": "Password is required."},
            status=400
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {"error": "Username already exists."},
            status=400
        )

    if User.objects.filter(email=email).exists():
        return Response(
            {"error": "Email already exists."},
            status=400
        )

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password
    )

    # Create normal Baza profile
    Profile.objects.create(
        user=user,
        role="Asker"
    )

    return Response({
        "message": "Account created successfully.",
        "username": user.username,
        "email": user.email,
    }, status=201)


# =========================================================
# LOGIN
# =========================================================

@api_view(["POST"])
def login_user(request):
    username = request.data.get("username", "").strip()
    password = request.data.get("password", "")

    if not username:
        return Response(
            {"error": "Username is required."},
            status=400
        )

    if not password:
        return Response(
            {"error": "Password is required."},
            status=400
        )

    user = authenticate(
        username=username,
        password=password
    )

    if user is None:
        return Response(
            {"error": "Invalid username or password."},
            status=401
        )

    token, created = Token.objects.get_or_create(user=user)

    profile, _ = Profile.objects.get_or_create(
        user=user,
        defaults={"role": "Asker"}
    )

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
            question_queryset = question_queryset.filter(
                question__icontains=search_text
            )
        if category_filter:
            question_queryset = question_queryset.filter(
                category=category_filter
            )
        if area_filter:
            question_queryset = question_queryset.filter(area=area_filter)
        if similar_only:
            question_queryset = question_queryset.filter(
                answers__isnull=False
            ).distinct()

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
                "username": (
                    question.user.username
                    if question.user
                    else None
                ),
                "created_at": question.created_at,
                "is_asker": bool(is_asker),
                "can_offer_help": bool(
                    vendor
                    and not vendor.is_suspended
                    and question.offers_allowed
                    and question.user_id != request.user.id
                    and not existing_offer
                ),
                "vendor_offer": (
                    _serialize_offer(existing_offer)
                    if existing_offer
                    else None
                ),
                "offers": [
                    _serialize_offer(
                        offer,
                        include_vendor_phone=(
                            offer.status == Offer.STATUS_ACCEPTED
                        ),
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
            return Response(
                {"error": "Please login before asking a question."},
                status=401
            )

        question_text = request.data.get("question", "").strip()

        if not question_text:
            return Response(
                {"error": "Question cannot be empty."},
                status=400
            )

        if questions_asked_today(request.user) >= 5:
            return Response(
                {"error": "Free accounts can post up to 5 questions a day."},
                status=400,
            )

        category = request.data.get("category", "General")
        area = request.data.get("area", "Kigali-wide")
        language = request.data.get("language", "English")
        valid_categories = {
            value for value, _ in Question._meta.get_field("category").choices
        }
        valid_areas = {
            value for value, _ in Question._meta.get_field("area").choices
        }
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


def _serialize_offer(
    offer,
    include_vendor_phone=False,
    include_purchase_outcome=False,
):
    vendor_rating = VendorRating.objects.filter(offer=offer).first()
    rating_summary = VendorRating.objects.filter(
        offer__vendor=offer.vendor
    ).aggregate(average=Avg("rating"), count=Count("id"))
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
            round(rating_summary["average"], 1)
            if rating_summary["average"] is not None
            else None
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
        return Response(
            {"error": "Only verified vendors can offer help."},
            status=403,
        )

    try:
        question = Question.objects.get(id=question_id)
    except Question.DoesNotExist:
        return Response({"error": "Question not found."}, status=404)

    if question.user_id == request.user.id:
        return Response(
            {"error": "You cannot offer help on your own question."},
            status=403,
        )

    if not question.offers_allowed:
        return Response(
            {"error": "The asker switched this question to advice only."},
            status=400,
        )

    allowed, limit_error = vendor_can_send_offer(vendor)
    if not allowed:
        return Response({"error": limit_error}, status=400)

    if Offer.objects.filter(vendor=vendor, question=question).exists():
        return Response(
            {"error": "You have already offered help on this question."},
            status=400,
        )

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
            return Response(
                {"error": "Selected product not found in your catalog."},
                status=400,
            )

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
        offer = Offer.objects.select_related(
            "vendor",
            "question",
        ).get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    if offer.question.user_id != request.user.id:
        return Response(
            {"error": "Only the person who asked the question can respond."},
            status=403,
        )

    if offer.status == Offer.STATUS_PENDING and offer.expires_at <= timezone.now():
        offer.status = Offer.STATUS_EXPIRED
        offer.save(update_fields=["status"])

    if offer.status != Offer.STATUS_PENDING:
        return Response(
            {"error": "This offer is no longer pending."},
            status=400,
        )

    action = request.data.get("action", "").lower()
    if action == "accept":
        offer.status = Offer.STATUS_ACCEPTED
        offer.accepted_at = timezone.now()
        offer.save(update_fields=["status", "accepted_at"])
    elif action == "ignore":
        offer.status = Offer.STATUS_IGNORED
        offer.save(update_fields=["status"])
    else:
        return Response(
            {"error": "Action must be 'accept' or 'ignore'."},
            status=400,
        )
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
        offer = Offer.objects.select_related(
            "vendor",
            "question",
        ).get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    if offer.question.user_id != request.user.id:
        return Response(
            {"error": "Only the person who asked can report the purchase."},
            status=403,
        )

    if offer.status != Offer.STATUS_ACCEPTED:
        return Response(
            {"error": "Accept the offer before reporting a purchase."},
            status=400,
        )

    outcome = request.data.get("outcome")
    valid_outcomes = {
        value for value, _ in Offer.PURCHASE_OUTCOME_CHOICES
    }
    if outcome not in valid_outcomes:
        return Response(
            {"error": "Choose Bought, Did not buy, or Still deciding."},
            status=400,
        )

    offer.purchase_outcome = outcome
    offer.purchase_reported_at = timezone.now()
    offer.save(update_fields=["purchase_outcome", "purchase_reported_at"])
    if outcome == Offer.PURCHASE_BOUGHT:
        refresh_question_status(offer.question)

    return Response(_serialize_offer(
        offer,
        include_vendor_phone=True,
        include_purchase_outcome=True,
    ))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def rate_vendor_offer(request, offer_id):
    try:
        offer = Offer.objects.select_related(
            "vendor",
            "question",
        ).get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    if offer.question.user_id != request.user.id:
        return Response(
            {"error": "Only the person who asked can rate this offer."},
            status=403,
        )

    if offer.status != Offer.STATUS_ACCEPTED:
        return Response(
            {"error": "Accept the offer before rating the vendor."},
            status=400,
        )

    if VendorRating.objects.filter(offer=offer).exists():
        return Response(
            {"error": "You have already rated this vendor."},
            status=400,
        )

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
# GET  = list direct chat messages for accepted offer
# POST = send a direct chat message
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def offer_chat_messages(request, offer_id):
    try:
        offer = Offer.objects.select_related(
            "vendor__user",
            "question__user",
        ).get(id=offer_id)
    except Offer.DoesNotExist:
        return Response({"error": "Offer not found."}, status=404)

    is_asker = offer.question.user_id == request.user.id
    is_vendor = offer.vendor.user_id == request.user.id

    if not (is_asker or is_vendor):
        return Response(
            {"error": "Only the asker or vendor can access this chat."},
            status=403,
        )

    if offer.status != Offer.STATUS_ACCEPTED:
        return Response(
            {"error": "Direct messaging is only available for accepted offers."},
            status=400,
        )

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
            return Response(
                {"error": "Message cannot be empty."},
                status=400,
            )

        msg = ChatMessage.objects.create(
            offer=offer,
            sender=request.user,
            text=text,
        )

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
# GET  = list answers
# POST = create answer
# =========================================================

@api_view(["GET", "POST"])
def question_answers(request, question_id):

    try:
        question = Question.objects.get(id=question_id)

    except Question.DoesNotExist:
        return Response(
            {"error": "Question not found."},
            status=404
        )

    # -----------------------------
    # GET ANSWERS
    # -----------------------------

    if request.method == "GET":

        answers = question.answers.all().order_by(
            "-is_best",
            "-upvotes",
            "created_at"
        )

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
                        vendor = Vendor.objects.filter(
                            user=answer.user
                        ).first()

                    if points >= 500:
                        helper_level = "Expert"

                    elif points >= 100:
                        helper_level = "Trusted"

                except Profile.DoesNotExist:
                    points = 0
            else:
                points = 0

            # The question owner can mark an answer as best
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
                "username": (
                    answer.user.username
                    if answer.user
                    else None
                ),
                "upvotes": answer.upvotes,
                "is_best": answer.is_best,
                "created_at": answer.created_at,
                "points": points,
                "helper_level": helper_level,
                "is_vendor": bool(is_vendor and vendor),
                "is_verified_vendor": bool(
                    vendor
                    and vendor.verification_status == Vendor.STATUS_VERIFIED
                ),
                "vendor_name": vendor.business_name if vendor else None,
                "vendor_badge": (
                    "Verified Vendor"
                    if vendor
                    and vendor.verification_status == Vendor.STATUS_VERIFIED
                    else "Vendor" if vendor else None
                ),
                "can_mark_best": can_mark_best,
            })

        return Response(data)

    # -----------------------------
    # POST ANSWER
    # -----------------------------

    if request.method == "POST":

        if not request.user.is_authenticated:
            return Response(
                {"error": "Please login before answering."},
                status=401
            )

        answer_text = request.data.get("answer", "").strip()

        if not answer_text:
            return Response(
                {"error": "Answer cannot be empty."},
                status=400
            )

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
            return Response(
                {"error": "A price answer must include where it was seen."},
                status=400,
            )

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
            and not Offer.objects.filter(
                vendor__user=request.user,
                question=question,
            ).exists()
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
        return Response(
            {"error": "Answer not found."},
            status=404
        )

    # Check whether this user already upvoted
    existing_upvote = AnswerUpvote.objects.filter(
        answer=answer,
        user=request.user
    ).first()

    if existing_upvote:
        return Response(
            {
                "error": "You have already upvoted this answer.",
                "upvotes": answer.upvotes,
            },
            status=400
        )

    # Create upvote record
    AnswerUpvote.objects.create(
        answer=answer,
        user=request.user
    )

    answer.upvotes += 1
    answer.save()
    add_points(answer.user, 5)

    return Response({
        "message": "Answer upvoted successfully.",
        "upvotes": answer.upvotes,
    })


# =========================================================
# MARK BEST ANSWER
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mark_best_answer(request, answer_id):

    try:
        answer = Answer.objects.get(id=answer_id)

    except Answer.DoesNotExist:
        return Response(
            {"error": "Answer not found."},
            status=404
        )

    question = answer.question

    # Only the person who asked the question
    # can choose the Best Answer
    if question.user != request.user:
        return Response(
            {
                "error":
                "Only the person who asked the question "
                "can choose the Best Answer."
            },
            status=403
        )

    # Remove previous Best Answer
    previous_best = Answer.objects.filter(
        question=question,
        is_best=True
    )

    for old_answer in previous_best:

        old_answer.is_best = False
        old_answer.save()

    answer.is_best = True
    answer.save()
    add_points(answer.user, 15)
    refresh_question_status(question)

    return Response({
        "message": "Best Answer selected successfully.",
        "answer_id": answer.id,
    })


# =========================================================
# USER PROFILE
# GET = view profile
# PUT = update profile
# =========================================================

def _serialize_vendor(
    vendor,
    include_reviews=False,
    include_products=True,
    include_phone=True,
):
    is_verified = (
        vendor.verification_status == Vendor.STATUS_VERIFIED
    )
    vendor_ratings = VendorRating.objects.filter(offer__vendor=vendor)
    rating_summary = vendor_ratings.aggregate(
        average=Avg("rating"),
        count=Count("id"),
    )
    data = {
        "id": vendor.id,
        "business_name": vendor.business_name,
        "description": vendor.description,
        "location": vendor.location,
        "category": vendor.category,
        "services": vendor.services,
        "is_verified": is_verified,
        "status": vendor.verification_status,
        "plan": vendor.plan,
        "is_suspended": vendor.is_suspended,
        "confirmed_reports": vendor.confirmed_reports,
        "typical_reply_minutes": vendor.typical_reply_minutes,
        "buyers_this_month": vendor_buyers_this_month(vendor),
        "vendor_badge": (
            "Verified Vendor" if is_verified else "Vendor"
        ),
        "average_rating": (
            round(rating_summary["average"], 1)
            if rating_summary["average"] is not None
            else None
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
            vendor_ratings.exclude(review="")
            .order_by("-created_at")
            .values("rating", "review", "created_at")[:5]
        )
    return data


# =========================================================
# VENDOR PRODUCTS
# GET  = list vendor's products
# POST = add product to vendor catalog
# =========================================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def vendor_product_list(request):
    try:
        vendor = Vendor.objects.get(user=request.user)
    except Vendor.DoesNotExist:
        return Response(
            {"error": "Vendor profile required."},
            status=403,
        )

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
            return Response(
                {"error": "Product name is required."},
                status=400,
            )

        description = request.data.get("description", "").strip()
        price_rwf = request.data.get("price_rwf")

        if price_rwf is not None and price_rwf != "":
            try:
                price_rwf = int(price_rwf)
                if price_rwf < 0:
                    raise ValueError
            except (ValueError, TypeError):
                return Response(
                    {"error": "Price must be a positive number."},
                    status=400,
                )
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

    profile, created = Profile.objects.get_or_create(
        user=user,
        defaults={"role": "Asker"}
    )
    vendor_data = _vendor_data_for_user(user)

    # -----------------------------
    # GET PROFILE
    # -----------------------------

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
            "vendor_badge": (
                vendor_data["vendor_badge"] if vendor_data else None
            ),
        })

    # -----------------------------
    # UPDATE PROFILE
    # -----------------------------

    if request.method == "PUT":

        profile.full_name = request.data.get(
            "full_name",
            profile.full_name
        )

        profile.phone = request.data.get(
            "phone",
            profile.phone
        )

        profile.location = request.data.get(
            "location",
            profile.location
        )

        profile.bio = request.data.get(
            "bio",
            profile.bio
        )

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
            "vendor_badge": (
                vendor_data["vendor_badge"] if vendor_data else None
            ),
        })


# =========================================================
# VENDOR PROFILE
#
# GET  = view vendor profile
# POST = create vendor profile
# PUT  = update vendor profile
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
    vendors = Vendor.objects.filter(
        verification_status=Vendor.STATUS_VERIFIED
    ).order_by("business_name")

    return Response([
        _serialize_vendor(vendor, include_phone=False) for vendor in vendors
    ])


@api_view(["GET"])
@permission_classes([AllowAny])
def public_vendor_detail(request, vendor_id):
    try:
        vendor = Vendor.objects.get(
            id=vendor_id,
            verification_status=Vendor.STATUS_VERIFIED,
        )
    except Vendor.DoesNotExist:
        return Response({"error": "Vendor not found."}, status=404)

    return Response(_serialize_vendor(vendor, include_reviews=True, include_phone=False))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def moderator_vendor_applications(request):
    if not _is_moderator(request.user):
        return Response(
            {"error": "Only moderators can view vendor applications."},
            status=403,
        )

    vendors = Vendor.objects.all().order_by("-created_at")

    return Response([
        _serialize_vendor(vendor) for vendor in vendors
    ])


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def moderator_vendor_detail(request, vendor_id):
    if not _is_moderator(request.user):
        return Response(
            {"error": "Only moderators can manage vendor applications."},
            status=403,
        )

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
            if not isinstance(is_verified, bool):
                return Response(
                    {"error": "A valid verification status is required."},
                    status=400,
                )
            requested_status = (
                Vendor.STATUS_VERIFIED
                if is_verified
                else Vendor.STATUS_REJECTED
            )

        valid_statuses = {
            status for status, _ in Vendor.VERIFICATION_STATUS_CHOICES
        }
        if requested_status not in valid_statuses:
            return Response(
                {"error": "Invalid verification status."},
                status=400,
            )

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

    # =====================================================
    # GET VENDOR PROFILE
    # =====================================================

    if request.method == "GET":

        try:
            vendor = Vendor.objects.get(user=user)

        except Vendor.DoesNotExist:
            return Response(
                {"error": "Vendor profile not found."},
                status=404
            )

        return Response({
            "username": user.username,
            "email": user.email,
            **_serialize_vendor(vendor),
        })

    # =====================================================
    # CREATE VENDOR PROFILE
    # =====================================================

    if request.method == "POST":

        # Check if user already has a vendor profile
        if Vendor.objects.filter(user=user).exists():

            return Response(
                {
                    "error":
                    "Vendor profile already exists."
                },
                status=400
            )

        business_name = request.data.get(
            "business_name",
            ""
        ).strip()

        description = request.data.get(
            "description",
            ""
        ).strip()

        phone = request.data.get(
            "phone",
            ""
        ).strip()

        location = request.data.get(
            "location",
            ""
        ).strip()

        category = request.data.get(
            "category",
            "Other"
        )

        services = request.data.get(
            "services",
            ""
        ).strip()

        # Required fields
        if not business_name:
            return Response(
                {"error": "Business name is required."},
                status=400
            )

        if not phone:
            return Response(
                {"error": "Phone number is required."},
                status=400
            )

        if not location:
            return Response(
                {"error": "Business location is required."},
                status=400
            )

        # Check valid category
        valid_categories = [
            choice[0]
            for choice in Vendor.CATEGORY_CHOICES
        ]

        if category not in valid_categories:
            category = "Other"

        # Create vendor
        vendor = Vendor.objects.create(
            user=user,
            business_name=business_name,
            description=description,
            phone=phone,
            location=location,
            category=category,
            services=services,
            is_verified=False
        )

        # Change user's role to Vendor
        user_profile, created = Profile.objects.get_or_create(
            user=user,
            defaults={"role": "Vendor"}
        )

        user_profile.role = "Vendor"
        user_profile.save()

        return Response({
            "message": "Vendor profile created successfully.",
            "username": user.username,
            "email": user.email,
            **_serialize_vendor(vendor),
        }, status=201)

    # =====================================================
    # UPDATE VENDOR PROFILE
    # =====================================================

    if request.method == "PUT":

        try:
            vendor = Vendor.objects.get(user=user)

        except Vendor.DoesNotExist:
            return Response(
                {"error": "Vendor profile not found."},
                status=404
            )

        business_name = request.data.get(
            "business_name",
            vendor.business_name
        ).strip()

        description = request.data.get(
            "description",
            vendor.description
        ).strip()

        phone = request.data.get(
            "phone",
            vendor.phone
        ).strip()

        location = request.data.get(
            "location",
            vendor.location
        ).strip()

        category = request.data.get(
            "category",
            vendor.category
        )

        services = request.data.get(
            "services",
            vendor.services
        ).strip()

        # Required fields
        if not business_name:
            return Response(
                {"error": "Business name is required."},
                status=400
            )

        if not phone:
            return Response(
                {"error": "Phone number is required."},
                status=400
            )

        if not location:
            return Response(
                {"error": "Business location is required."},
                status=400
            )

        # Check valid category
        valid_categories = [
            choice[0]
            for choice in Vendor.CATEGORY_CHOICES
        ]

        if category not in valid_categories:
            category = "Other"

        vendor.business_name = business_name
        vendor.description = description
        vendor.phone = phone
        vendor.location = location
        vendor.category = category
        vendor.services = services

        # Do not automatically verify the vendor.
        # Moderator verification will be added later.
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

    # Only moderators/staff can access this page
    is_moderator = (
        request.user.is_staff
        or (
            hasattr(request.user, "profile")
            and request.user.profile.role == "Moderator"
        )
    )

    if not is_moderator:
        return Response({
            "error": "Only moderators can access vendor verification."
        }, status=403)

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


# =========================================================
# VERIFY VENDOR
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_vendor(request, vendor_id):

    # Only moderators/staff can verify
    is_moderator = (
        request.user.is_staff
        or (
            hasattr(request.user, "profile")
            and request.user.profile.role == "Moderator"
        )
    )

    if not is_moderator:
        return Response({
            "error": "Only moderators can verify vendors."
        }, status=403)

    try:
        vendor = Vendor.objects.get(
            id=vendor_id
        )

    except Vendor.DoesNotExist:
        return Response({
            "error": "Vendor not found."
        }, status=404)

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
        return Response(
            {"error": "Only the asker can change this question."},
            status=403,
        )

    if "offers_allowed" in request.data:
        question.offers_allowed = bool(request.data.get("offers_allowed"))
        question.save(update_fields=["offers_allowed"])

    return Response({
        "id": question.id,
        "offers_allowed": question.offers_allowed,
    })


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
        return Response(
            {"error": "Trusted helpers can confirm that a price is still correct."},
            status=403,
        )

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
        return Response(
            {"error": "Only the asker can report this offer."},
            status=403,
        )

    reason = request.data.get("reason", "spam").strip() or "spam"
    details = request.data.get("details", "").strip()
    report, created = Report.objects.get_or_create(
        offer=offer,
        reporter=request.user,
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
    points = PricePoint.objects.all().order_by("-last_confirmed_at")[:80]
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


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def moderator_reports(request, report_id=None):
    if not _is_moderator(request.user):
        return Response({"error": "Only moderators can review reports."}, status=403)

    if request.method == "GET":
        reports = Report.objects.select_related(
            "offer__vendor", "offer__question", "reporter"
        ).order_by("-created_at")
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
