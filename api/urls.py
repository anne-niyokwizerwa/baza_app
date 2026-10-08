from django.urls import path

from .views import (
    home,
    create_question,
    create_vendor_offer,
    respond_to_vendor_offer,
    report_offer_purchase,
    rate_vendor_offer,
    report_offer,
    offer_chat_messages,
    question_answers,
    upvote_answer,
    mark_best_answer,
    confirm_price_answer,
    update_question_settings,
    register_user,
    login_user,
    profile,
    vendor_profile,
    vendor_product_list,
    vendor_product_detail,
    moderator_vendor_applications,
    moderator_vendor_detail,
    moderator_reports,
    moderator_remove_question,
    public_vendor_list,
    public_vendor_detail,
    vendor_verification_list,
    verify_vendor,
    follow_ups,
    price_library,
)

urlpatterns = [
    path("", home),

    path("questions/", create_question),
    path("questions/<int:question_id>/settings/", update_question_settings),
    path(
        "questions/<int:question_id>/offers/",
        create_vendor_offer,
    ),
    path(
        "offers/<int:offer_id>/respond/",
        respond_to_vendor_offer,
    ),
    path(
        "offers/<int:offer_id>/purchase-outcome/",
        report_offer_purchase,
    ),
    path(
        "offers/<int:offer_id>/rating/",
        rate_vendor_offer,
    ),
    path(
        "offers/<int:offer_id>/messages/",
        offer_chat_messages,
    ),
    path(
        "questions/<int:question_id>/answers/",
        question_answers
    ),

    path(
        "answers/<int:answer_id>/upvote/",
        upvote_answer
    ),

    path(
        "answers/<int:answer_id>/best/",
        mark_best_answer
    ),
    path(
        "answers/<int:answer_id>/confirm/",
        confirm_price_answer,
    ),
    path("offers/<int:offer_id>/report/", report_offer),
    path("follow-ups/", follow_ups),
    path("prices/", price_library),

    path("register/", register_user),
    path("login/", login_user),

    path("profile/", profile),

    path("vendor/profile/", vendor_profile),
    path("vendor/products/", vendor_product_list),
    path("vendor/products/<int:product_id>/", vendor_product_detail),
    path("vendors/", public_vendor_list),
    path("vendors/<int:vendor_id>/", public_vendor_detail),

    path("moderator/vendors/", moderator_vendor_applications),
    path("moderator/vendors/<int:vendor_id>/", moderator_vendor_detail),
    path("moderator/reports/", moderator_reports),
    path("moderator/reports/<int:report_id>/", moderator_reports),
    path("moderator/questions/<int:question_id>/", moderator_remove_question),
    path( "moderator/vendors/",vendor_verification_list),
    path( "moderator/vendors/<int:vendor_id>/verify/", verify_vendor),
]