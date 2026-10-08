from django.contrib import admin
from .models import Offer, Profile, Vendor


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
		"verification_status",
		"is_verified",
	)
	list_filter = ("category", "verification_status")
	readonly_fields = ("is_verified",)
	search_fields = ("business_name", "user__username")


@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
	list_display = ("vendor", "question", "status", "created_at", "expires_at")
	list_filter = ("status",)
	search_fields = ("vendor__business_name", "question__question")
	readonly_fields = ("created_at", "expires_at")
