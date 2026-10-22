from django.contrib import admin
from .models import Answer, Offer, PricePoint, Profile, Question, Report, Vendor
from .models import Payment, VendorSubscription



@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
	list_display = ("user", "role", "points")
	list_filter = ("role",)
	search_fields = ("user__username", "user__email")


@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
	list_display = (
		"business_name",
		"user",
		"category",
		"plan",
		"verification_status",
		"is_verified",
		"is_suspended",
	)
	list_filter = ("category", "verification_status", "plan")
	readonly_fields = ("is_verified",)
	search_fields = ("business_name", "user__username")


@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
	list_display = ("vendor", "question", "status", "created_at", "expires_at")
	list_filter = ("status",)
	search_fields = ("vendor__business_name", "question__question")
	readonly_fields = ("created_at", "expires_at")


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
	list_display = ("question", "category", "area", "status", "created_at")
	list_filter = ("category", "area", "status")


@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
	list_display = ("answer", "question", "price_rwf", "is_best", "created_at")


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
	list_display = ("offer", "reason", "status", "created_at")
	list_filter = ("status", "reason")


@admin.register(PricePoint)
class PricePointAdmin(admin.ModelAdmin):
	list_display = ("item", "area", "price_rwf", "last_confirmed_at")

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "vendor", "plan", "amount_rwf", "transaction_id",
        "status", "submitted_at", "reviewed_by",
    )
    list_filter = ("status", "plan")
    search_fields = (
        "vendor__business_name", "transaction_id", "phone_number",
    )
    readonly_fields = ("submitted_at", "reviewed_at")


@admin.register(VendorSubscription)
class VendorSubscriptionAdmin(admin.ModelAdmin):
    list_display = ("vendor", "plan", "started_at", "expires_at")
    list_filter = ("plan",)