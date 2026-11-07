from django.urls import path

from .google_views import google_login

from .views import (
    vendor_reactivate_plan,
    vendor_cancel_plan,
    vendor_offers,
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
    price_insights,
    check_fair_price,
    submit_price_point,
    helper_leaderboard,
    vendor_matching_questions,
    vendor_send_offer,
    vendor_payments,
    momo_initiate_payment,
    momo_verify_or_confirm,
    vendor_billing_status,
    moderator_payment_list,
    moderator_review_payment,
    vendor_stats,
    edit_question,
    my_answers,
    request_password_reset,
    confirm_password_reset,
)

urlpatterns = [
    path("", home),

    # Questions
    path("questions/", create_question),
    path("questions/<int:question_id>/settings/", update_question_settings),
    path("questions/<int:question_id>/offers/", create_vendor_offer),
    path("questions/<int:question_id>/edit/", edit_question),
    path("questions/<int:question_id>/answers/", question_answers),

    # Offers
    path("offers/<int:offer_id>/respond/", respond_to_vendor_offer),
    path("offers/<int:offer_id>/purchase-outcome/", report_offer_purchase),
    path("offers/<int:offer_id>/rating/", rate_vendor_offer),
    path("offers/<int:offer_id>/messages/", offer_chat_messages),
    path("offers/<int:offer_id>/report/", report_offer),

    # Answers
    path("answers/<int:answer_id>/upvote/", upvote_answer),
    path("answers/<int:answer_id>/best/", mark_best_answer),
    path("answers/<int:answer_id>/confirm/", confirm_price_answer),

    # Misc
    path("follow-ups/", follow_ups),
    path("prices/", price_library),
    path("my-answers/", my_answers),

    # Auth & password reset
    path("register/", register_user),
    path("login/", login_user),
    path("google-login/", google_login),
    path("password-reset/", request_password_reset),
    path("password-reset/confirm/", confirm_password_reset),
    path("profile/", profile),

    # Vendor routes
    path("vendor/profile/", vendor_profile),
    path("vendor/products/", vendor_product_list),
    path("vendor/products/<int:product_id>/", vendor_product_detail),
    path("vendor/questions/", vendor_matching_questions),
    path("vendor/questions/<int:question_id>/offers/", vendor_send_offer),
    path("vendor/payments/", vendor_payments),
    path("vendor/billing/", vendor_billing_status),
    path("vendor/stats/", vendor_stats),
    path("vendor/offers/", vendor_offers),
    path("vendor/cancel/", vendor_cancel_plan),
    path("vendor/reactivate/", vendor_reactivate_plan),

    # Public vendor listings
    path("vendors/", public_vendor_list),
    path("vendors/<int:vendor_id>/", public_vendor_detail),

    # Moderator routes
    path("moderator/vendors/", moderator_vendor_applications),
    path("moderator/vendors/<int:vendor_id>/", moderator_vendor_detail),
    path("moderator/reports/", moderator_reports),
    path("moderator/reports/<int:report_id>/", moderator_reports),
    path("moderator/questions/<int:question_id>/", moderator_remove_question),
    path("moderator/vendors/", vendor_verification_list),
    path("moderator/vendors/<int:vendor_id>/verify/", verify_vendor),
    path("moderator/payments/", moderator_payment_list),
    path("moderator/payments/<int:payment_id>/", moderator_review_payment),
]


from .google_views import google_login

from .views import (
    vendor_reactivate_plan,
    vendor_cancel_plan,
    vendor_offers,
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
    vendor_matching_questions,
    vendor_send_offer,
    vendor_payments,
    vendor_billing_status,
    moderator_payment_list,
    moderator_review_payment,
    vendor_stats,
    edit_question,
    my_answers,
    request_password_reset,
    confirm_password_reset,
    moderator_user_list,
    moderator_user_detail,
    moderator_stats,
    moderator_products,
    moderator_questions,
    moderator_reviews,
)

urlpatterns = [
    path("", home),

    path("questions/", create_question),
    path("questions/<int:question_id>/settings/", update_question_settings),
    path("questions/<int:question_id>/offers/", create_vendor_offer),
    path("questions/<int:question_id>/edit/", edit_question),
    path("questions/<int:question_id>/answers/", question_answers),

    path("offers/<int:offer_id>/respond/", respond_to_vendor_offer),
    path("offers/<int:offer_id>/purchase-outcome/", report_offer_purchase),
    path("offers/<int:offer_id>/rating/", rate_vendor_offer),
    path("offers/<int:offer_id>/messages/", offer_chat_messages),
    path("offers/<int:offer_id>/report/", report_offer),

    path("answers/<int:answer_id>/upvote/", upvote_answer),
    path("answers/<int:answer_id>/best/", mark_best_answer),
    path("answers/<int:answer_id>/confirm/", confirm_price_answer),

    path("follow-ups/", follow_ups),
    path("prices/", price_library),
    path("my-answers/", my_answers),

    # AUTH & PASSWORD RESET
    path("register/", register_user),
    path("login/", login_user),
    path("google-login/", google_login),
    path("password-reset/", request_password_reset),
    path("password-reset/confirm/", confirm_password_reset),

    path("profile/", profile),

    # VENDORS
    path("vendor/profile/", vendor_profile),
    path("vendor/products/", vendor_product_list),
    path("vendor/products/<int:product_id>/", vendor_product_detail),
    path("vendor/questions/", vendor_matching_questions),
    path("vendor/questions/<int:question_id>/offers/", vendor_send_offer),
    path("vendor/payments/", vendor_payments),
    path("vendor/billing/", vendor_billing_status),
    path("vendor/stats/", vendor_stats),

    path("vendors/", public_vendor_list),
    path("vendors/<int:vendor_id>/", public_vendor_detail),

    # MODERATOR
    path("moderator/vendors/", moderator_vendor_applications),
    path("moderator/vendors/<int:vendor_id>/", moderator_vendor_detail),
    path("moderator/reports/", moderator_reports),
    path("moderator/reports/<int:report_id>/", moderator_reports),
    path("moderator/questions/<int:question_id>/", moderator_remove_question),
    path("moderator/vendors/", vendor_verification_list),
    path("moderator/vendors/<int:vendor_id>/verify/", verify_vendor),
    path("moderator/payments/", moderator_payment_list),
    path("moderator/payments/<int:payment_id>/", moderator_review_payment),

    path("vendor/offers/", vendor_offers),
    path("vendor/cancel/", vendor_cancel_plan),
    path("vendor/reactivate/", vendor_reactivate_plan),
]


from .views import (
    vendor_reactivate_plan,
    vendor_cancel_plan,
    vendor_offers,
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
    vendor_matching_questions,
    vendor_send_offer,
    vendor_payments,
    vendor_billing_status,
    moderator_payment_list,
    moderator_review_payment,
    vendor_stats,
    edit_question,
    my_answers,
    request_password_reset,
    confirm_password_reset,
)

urlpatterns = [
    path("", home),

    path("questions/", create_question),
    path("questions/<int:question_id>/settings/", update_question_settings),
    path("questions/<int:question_id>/offers/", create_vendor_offer),
    path("questions/<int:question_id>/edit/", edit_question),
    path("questions/<int:question_id>/answers/", question_answers),

    path("offers/<int:offer_id>/respond/", respond_to_vendor_offer),
    path("offers/<int:offer_id>/purchase-outcome/", report_offer_purchase),
    path("offers/<int:offer_id>/rating/", rate_vendor_offer),
    path("offers/<int:offer_id>/messages/", offer_chat_messages),
    path("offers/<int:offer_id>/report/", report_offer),

    path("answers/<int:answer_id>/upvote/", upvote_answer),
    path("answers/<int:answer_id>/best/", mark_best_answer),
    path("answers/<int:answer_id>/confirm/", confirm_price_answer),

    path("follow-ups/", follow_ups),
    path("prices/", price_library),
    path("my-answers/", my_answers),

    # AUTH & PASSWORD RESET
    path("register/", register_user),
    path("login/", login_user),
    path("google-login/", google_login),
    path("password-reset/", request_password_reset),
    path("password-reset/confirm/", confirm_password_reset),

    path("profile/", profile),

    # VENDORS
    path("vendor/profile/", vendor_profile),
    path("vendor/products/", vendor_product_list),
    path("vendor/products/<int:product_id>/", vendor_product_detail),
    path("vendor/questions/", vendor_matching_questions),
    path("vendor/questions/<int:question_id>/offers/", vendor_send_offer),
    path("vendor/payments/", vendor_payments),
    path("vendor/billing/", vendor_billing_status),
    path("vendor/stats/", vendor_stats),

    path("vendors/", public_vendor_list),
    path("vendors/<int:vendor_id>/", public_vendor_detail),

    # MODERATOR
    path("moderator/vendors/", moderator_vendor_applications),
    path("moderator/vendors/<int:vendor_id>/", moderator_vendor_detail),
    path("moderator/reports/", moderator_reports),
    path("moderator/reports/<int:report_id>/", moderator_reports),
    path("moderator/questions/<int:question_id>/", moderator_remove_question),
    path("moderator/vendors/", vendor_verification_list),
    path("moderator/vendors/<int:vendor_id>/verify/", verify_vendor),
    path("moderator/payments/", moderator_payment_list),
    path("moderator/payments/<int:payment_id>/", moderator_review_payment),
    path("vendor/offers/", vendor_offers),
    path("vendor/cancel/", vendor_cancel_plan),
    path("vendor/reactivate/", vendor_reactivate_plan),
]






urlpatterns = [
    path("", home),

    path("questions/", create_question),
    path("questions/<int:question_id>/settings/", update_question_settings),
    path("questions/<int:question_id>/offers/", create_vendor_offer),
    path("questions/<int:question_id>/edit/", edit_question),
    path("questions/<int:question_id>/answers/", question_answers),
    
    path("offers/<int:offer_id>/respond/", respond_to_vendor_offer),
    path("offers/<int:offer_id>/purchase-outcome/", report_offer_purchase),
    path("offers/<int:offer_id>/rating/", rate_vendor_offer),
    path("offers/<int:offer_id>/messages/", offer_chat_messages),
    path("offers/<int:offer_id>/report/", report_offer),

    path("answers/<int:answer_id>/upvote/", upvote_answer),
    path("answers/<int:answer_id>/best/", mark_best_answer),
    path("answers/<int:answer_id>/confirm/", confirm_price_answer),
    
    path("follow-ups/", follow_ups),
    path("prices/", price_library),
    path("prices/insights/", price_insights),
    path("prices/check-fairness/", check_fair_price),
    path("prices/submit/", submit_price_point),
    path("leaderboard/", helper_leaderboard),
    path("my-answers/", my_answers),

    # AUTH & PASSWORD RESET
    path("register/", register_user),
    path("login/", login_user),
    path("google-login/", google_login),
    path("password-reset/", request_password_reset),
    path("password-reset/confirm/", confirm_password_reset),

    path("profile/", profile),

    # VENDORS
    path("vendor/profile/", vendor_profile),
    path("vendor/products/", vendor_product_list),
    path("vendor/products/<int:product_id>/", vendor_product_detail),
    path("vendor/questions/", vendor_matching_questions),
    path("vendor/questions/<int:question_id>/offers/", vendor_send_offer),
    path("vendor/payments/", vendor_payments),
    path("vendor/payments/momo/initiate/", momo_initiate_payment),
    path("vendor/payments/momo/<int:payment_id>/verify/", momo_verify_or_confirm),
    path("vendor/billing/", vendor_billing_status),
    path("vendor/stats/", vendor_stats),
    
    path("vendors/", public_vendor_list),
    path("vendors/<int:vendor_id>/", public_vendor_detail),

    # MODERATOR
    path("moderator/vendors/", moderator_vendor_applications),
    path("moderator/vendors/<int:vendor_id>/", moderator_vendor_detail),
    path("moderator/reports/", moderator_reports),
    path("moderator/reports/<int:report_id>/", moderator_reports),
    path("moderator/questions/<int:question_id>/", moderator_remove_question),
    path("moderator/vendors/", vendor_verification_list),
    path("moderator/vendors/<int:vendor_id>/verify/", verify_vendor),
    path("moderator/payments/", moderator_payment_list),
    path("moderator/payments/<int:payment_id>/", moderator_review_payment),
    path("moderator/users/", moderator_user_list),
    path("moderator/users/<int:user_id>/", moderator_user_detail),
    path("moderator/stats/", moderator_stats),
    path("moderator/products/", moderator_products),
    path("moderator/products/<int:product_id>/", moderator_products),
    path("moderator/all-questions/", moderator_questions),
    path("moderator/all-questions/<int:question_id>/", moderator_questions),
    path("moderator/reviews/", moderator_reviews),
    path("moderator/reviews/<int:rating_id>/", moderator_reviews),
    path("vendor/offers/", vendor_offers),
    path("vendor/cancel/", vendor_cancel_plan),
    path("vendor/reactivate/", vendor_reactivate_plan),
]