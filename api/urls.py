from django.urls import path

from .views import (
    home,
    create_question,
    create_vendor_offer,
    respond_to_vendor_offer,
    report_offer_purchase,
    rate_vendor_offer,
    offer_chat_messages,
    question_answers,
    upvote_answer,
    mark_best_answer,
    register_user,
    login_user,
    profile,
    vendor_profile,
    vendor_product_list,
    vendor_product_detail,
    moderator_vendor_applications,
    moderator_vendor_detail,
    public_vendor_list,
    public_vendor_detail,
    vendor_verification_list,
    verify_vendor
)

urlpatterns = [
    path("", home),

    path("questions/", create_question),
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
    path( "moderator/vendors/",vendor_verification_list),
    path( "moderator/vendors/<int:vendor_id>/verify/", verify_vendor),
]