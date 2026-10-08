from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import Answer, ChatMessage, Offer, Product, Profile, Question, Vendor, VendorRating


class ProfileApiTests(APITestCase):
	def test_profile_can_be_loaded_with_auth_token(self):
		user = get_user_model().objects.create_user(
			username="profile-user",
			email="profile@example.com",
			password="test-password",
		)
		token = Token.objects.create(user=user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {token.key}"
		)

		response = self.client.get("/api/profile/")

		self.assertEqual(response.status_code, 200)
		self.assertEqual(response.data["username"], user.username)
		self.assertEqual(response.data["role"], "Asker")


class QuestionDiscoveryApiTests(APITestCase):
	def test_question_category_area_and_search_filters(self):
		user = get_user_model().objects.create_user(
			username="question-asker",
			email="question-asker@example.com",
			password="test-password",
		)
		token = Token.objects.create(user=user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {token.key}"
		)

		create_response = self.client.post(
			"/api/questions/",
			{
				"question": "Where can I buy a second-hand iPhone 13?",
				"category": "Electronics",
				"area": "Remera",
			},
			format="json",
		)

		self.assertEqual(create_response.status_code, 201)
		self.assertEqual(create_response.data["category"], "Electronics")
		self.assertEqual(create_response.data["area"], "Remera")

		search_response = self.client.get(
			"/api/questions/?search=iphone&category=Electronics&area=Remera"
		)
		self.assertEqual(search_response.status_code, 200)
		self.assertEqual(len(search_response.data), 1)
		self.assertEqual(search_response.data[0]["id"], create_response.data["id"])

		filtered_response = self.client.get(
			"/api/questions/?category=Food"
		)
		self.assertEqual(filtered_response.data, [])


class ModeratorVendorApiTests(APITestCase):
	def setUp(self):
		self.moderator = get_user_model().objects.create_user(
			username="moderator-user",
			email="moderator@example.com",
			password="test-password",
		)
		self.profile = Profile.objects.create(
			user=self.moderator,
			role="Moderator",
		)
		self.token = Token.objects.create(user=self.moderator)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {self.token.key}"
		)

		self.vendor_user = get_user_model().objects.create_user(
			username="vendor-user",
			email="vendor@example.com",
			password="test-password",
		)
		Vendor.objects.create(
			user=self.vendor_user,
			business_name="Kigali Tech Store",
			phone="0781234567",
			location="Nyarugenge, Kigali",
			category="Electronics",
			services="Laptops, phones, accessories",
		)

	def test_moderator_can_list_vendor_applications(self):
		response = self.client.get("/api/moderator/vendors/")

		self.assertEqual(response.status_code, 200)
		self.assertGreater(len(response.data), 0)
		self.assertEqual(response.data[0]["business_name"], "Kigali Tech Store")

	def test_non_moderator_cannot_access_vendor_applications(self):
		token = Token.objects.create(user=self.vendor_user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {token.key}"
		)

		list_response = self.client.get("/api/moderator/vendors/")
		update_response = self.client.patch(
			f"/api/moderator/vendors/{Vendor.objects.get(user=self.vendor_user).id}/",
			{"status": "Verified Vendor"},
			format="json",
		)

		self.assertEqual(list_response.status_code, 403)
		self.assertEqual(update_response.status_code, 403)

	def test_moderator_can_verify_vendor(self):
		vendor = Vendor.objects.get(user=self.vendor_user)

		response = self.client.patch(
			f"/api/moderator/vendors/{vendor.id}/",
			{"is_verified": True},
			format="json",
		)

		self.assertEqual(response.status_code, 200)
		self.assertTrue(response.data["is_verified"])
		self.assertEqual(response.data["status"], "Verified Vendor")
		vendor.refresh_from_db()
		self.assertTrue(vendor.is_verified)

	def test_moderator_rejection_survives_reloading_applications(self):
		vendor = Vendor.objects.get(user=self.vendor_user)

		response = self.client.patch(
			f"/api/moderator/vendors/{vendor.id}/",
			{"status": "Rejected"},
			format="json",
		)

		self.assertEqual(response.status_code, 200)
		self.assertEqual(response.data["status"], "Rejected")

		applications_response = self.client.get(
			"/api/moderator/vendors/"
		)

		self.assertEqual(
			applications_response.data[0]["status"],
			"Rejected",
		)


class VendorProfileApiTests(APITestCase):
	def setUp(self):
		self.user = get_user_model().objects.create_user(
			username="vendor-user",
			email="vendor@example.com",
			password="test-password",
		)
		token = Token.objects.create(user=self.user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {token.key}"
		)

	def test_vendor_creation_links_vendor_data_to_user_profile(self):
		vendor_data = {
			"business_name": "Baza Market",
			"description": "Local goods and services",
			"phone": "+250700000000",
			"location": "Kigali",
			"services": "Food and household products",
			"category": "Food",
			"is_verified": True,
		}

		create_response = self.client.post(
			"/api/vendor/profile/",
			vendor_data,
			format="json",
		)

		self.assertEqual(create_response.status_code, 201)
		self.assertFalse(create_response.data["is_verified"])
		self.assertEqual(create_response.data["vendor_badge"], "Vendor")

		profile_response = self.client.get("/api/profile/")

		self.assertEqual(profile_response.status_code, 200)
		self.assertEqual(profile_response.data["role"], "Vendor")
		self.assertEqual(profile_response.data["vendor_badge"], "Vendor")
		self.assertEqual(
			profile_response.data["vendor"]["business_name"],
			vendor_data["business_name"],
		)

	def test_verified_vendor_gets_verified_badge_in_both_apis(self):
		self.client.post(
			"/api/vendor/profile/",
			{
				"business_name": "Baza Market",
				"phone": "+250700000000",
				"location": "Kigali",
				"category": "Food",
			},
			format="json",
		)

		vendor = Vendor.objects.get(user=self.user)
		vendor.verification_status = Vendor.STATUS_VERIFIED
		vendor.save()

		vendor_response = self.client.get("/api/vendor/profile/")
		profile_response = self.client.get("/api/profile/")

		self.assertTrue(vendor_response.data["is_verified"])
		self.assertEqual(
			vendor_response.data["vendor_badge"],
			"Verified Vendor",
		)
		self.assertEqual(
			profile_response.data["vendor_badge"],
			"Verified Vendor",
		)


class VendorOfferApiTests(APITestCase):
	def setUp(self):
		self.vendor_user = get_user_model().objects.create_user(
			username="offer-vendor",
			email="offer-vendor@example.com",
			password="test-password",
		)
		self.vendor_profile = Profile.objects.create(
			user=self.vendor_user,
			role="Vendor",
		)
		self.vendor = Vendor.objects.create(
			user=self.vendor_user,
			business_name="Kigali Tech Store",
			description="Affordable phones and electronics.",
			phone="0781234567",
			location="Nyarugenge, Kigali",
			category="Electronics",
			services="Laptops, phones, accessories",
			verification_status=Vendor.STATUS_VERIFIED,
		)
		self.token = Token.objects.create(user=self.vendor_user)
		self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")
		self.question = Question.objects.create(
			user=get_user_model().objects.create_user(
				username="asker-user",
				email="asker@example.com",
				password="test-password",
			),
			question="Where can I buy affordable phones in Kigali?",
		)

	def test_verified_vendor_can_create_offer_for_question(self):
		question_response = self.client.get("/api/questions/")
		self.assertTrue(question_response.data[0]["can_offer_help"])
		self.assertIsNone(question_response.data[0]["vendor_offer"])

		response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)

		self.assertEqual(response.status_code, 201)
		self.assertEqual(response.data["status"], "Pending")
		self.assertEqual(response.data["vendor_name"], "Kigali Tech Store")
		self.assertEqual(
			response.data["vendor_description"],
			"Affordable phones and electronics.",
		)
		created_at = response.data["created_at"]
		expires_at = response.data["expires_at"]
		self.assertEqual(expires_at - created_at, timedelta(days=2))
		self.assertEqual(Offer.objects.count(), 1)

		question_response = self.client.get("/api/questions/")
		question_data = question_response.data[0]
		self.assertFalse(question_data["can_offer_help"])
		self.assertEqual(
			question_data["vendor_offer"]["status"],
			Offer.STATUS_PENDING,
		)

	def test_verified_vendor_answers_include_public_vendor_badge(self):
		Answer.objects.create(
			question=self.question,
			user=self.vendor_user,
			answer="Kigali Tech Store can help with this.",
		)

		response = self.client.get(
			f"/api/questions/{self.question.id}/answers/"
		)

		self.assertEqual(response.status_code, 200)
		self.assertTrue(response.data[0]["is_vendor"])
		self.assertTrue(response.data[0]["is_verified_vendor"])
		self.assertEqual(response.data[0]["vendor_name"], "Kigali Tech Store")
		self.assertEqual(response.data[0]["vendor_badge"], "Verified Vendor")

	def test_duplicate_offer_is_rejected(self):
		Offer.objects.create(
			vendor=self.vendor,
			question=self.question,
			status=Offer.STATUS_PENDING,
		)

		response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)

		self.assertEqual(response.status_code, 400)
		self.assertIn("already offered", response.data["error"].lower())

	def test_vendor_cannot_offer_on_own_question(self):
		self.question.user = self.vendor_user
		self.question.save(update_fields=["user"])

		question_response = self.client.get("/api/questions/")
		self.assertTrue(question_response.data[0]["is_asker"])
		self.assertFalse(question_response.data[0]["can_offer_help"])

		response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)

		self.assertEqual(response.status_code, 403)
		self.assertEqual(Offer.objects.count(), 0)

	def test_unverified_vendor_cannot_offer_help(self):
		self.vendor.verification_status = Vendor.STATUS_PENDING
		self.vendor.save()

		response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)

		self.assertEqual(response.status_code, 403)
		self.assertEqual(Offer.objects.count(), 0)

	def test_non_vendor_profile_cannot_offer_even_with_verified_record(self):
		self.vendor_profile.role = "Asker"
		self.vendor_profile.save(update_fields=["role"])

		question_response = self.client.get("/api/questions/")
		self.assertFalse(question_response.data[0]["can_offer_help"])

		answer_response = self.client.post(
			f"/api/questions/{self.question.id}/answers/",
			{"answer": "Here is a useful answer."},
			format="json",
		)
		self.assertFalse(answer_response.data["can_offer_help"])

		offer_response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)
		self.assertEqual(offer_response.status_code, 403)

	def test_asker_sees_offer_and_phone_only_after_accepting(self):
		Answer.objects.create(
			question=self.question,
			user=self.vendor_user,
			answer="We can help you find an affordable phone.",
		)
		create_response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)
		self.assertEqual(create_response.status_code, 201)
		offer_id = create_response.data["id"]

		asker_token = Token.objects.create(user=self.question.user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {asker_token.key}"
		)
		question_response = self.client.get("/api/questions/")
		question_data = question_response.data[0]
		self.assertEqual(len(question_data["offers"]), 1)
		self.assertEqual(question_data["offers"][0]["vendor_name"], "Kigali Tech Store")
		self.assertNotIn("vendor_phone", question_data["offers"][0])

		accept_response = self.client.patch(
			f"/api/offers/{offer_id}/respond/",
			{"action": "accept"},
			format="json",
		)
		self.assertEqual(accept_response.status_code, 200)
		self.assertEqual(accept_response.data["status"], Offer.STATUS_ACCEPTED)
		self.assertEqual(accept_response.data["vendor_phone"], "0781234567")

	def test_asker_can_rate_vendor_after_accepting_offer(self):
		Answer.objects.create(
			question=self.question,
			user=self.vendor_user,
			answer="We can help you find an affordable phone.",
		)
		offer_response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)
		offer_id = offer_response.data["id"]

		asker_token = Token.objects.create(user=self.question.user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {asker_token.key}"
		)
		accept_response = self.client.patch(
			f"/api/offers/{offer_id}/respond/",
			{"action": "accept"},
			format="json",
		)
		self.assertEqual(accept_response.status_code, 200)

		rating_response = self.client.post(
			f"/api/offers/{offer_id}/rating/",
			{"rating": 5, "review": "Helpful and responsive."},
			format="json",
		)

		self.assertEqual(rating_response.status_code, 201)
		self.assertEqual(rating_response.data["rating"], 5)
		self.assertEqual(
			rating_response.data["review"],
			"Helpful and responsive.",
		)

	def test_asker_can_report_purchase_after_accepting_offer(self):
		Answer.objects.create(
			question=self.question,
			user=self.vendor_user,
			answer="We can help you find an affordable phone.",
		)
		offer_response = self.client.post(
			f"/api/questions/{self.question.id}/offers/",
			format="json",
		)
		offer_id = offer_response.data["id"]
		asker_token = Token.objects.create(user=self.question.user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {asker_token.key}"
		)
		self.client.patch(
			f"/api/offers/{offer_id}/respond/",
			{"action": "accept"},
			format="json",
		)

		response = self.client.patch(
			f"/api/offers/{offer_id}/purchase-outcome/",
			{"outcome": "Bought"},
			format="json",
		)

		self.assertEqual(response.status_code, 200)
		self.assertEqual(response.data["purchase_outcome"], "Bought")
		question_response = self.client.get("/api/questions/")
		self.assertEqual(
			question_response.data[0]["offers"][0]["purchase_outcome"],
			"Bought",
		)

	def test_only_question_owner_can_respond_to_offer(self):
		offer = Offer.objects.create(
			vendor=self.vendor,
			question=self.question,
			status=Offer.STATUS_PENDING,
		)

		response = self.client.patch(
			f"/api/offers/{offer.id}/respond/",
			{"action": "accept"},
			format="json",
		)

		self.assertEqual(response.status_code, 403)
		offer.refresh_from_db()
		self.assertEqual(offer.status, Offer.STATUS_PENDING)

	def test_asker_can_ignore_offer_without_vendor_contact(self):
		offer = Offer.objects.create(
			vendor=self.vendor,
			question=self.question,
			status=Offer.STATUS_PENDING,
		)
		asker_token = Token.objects.create(user=self.question.user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {asker_token.key}"
		)

		response = self.client.patch(
			f"/api/offers/{offer.id}/respond/",
			{"action": "ignore"},
			format="json",
		)

		self.assertEqual(response.status_code, 200)
		self.assertEqual(response.data["status"], Offer.STATUS_IGNORED)
		self.assertNotIn("vendor_phone", response.data)
		question_response = self.client.get("/api/questions/")
		self.assertEqual(question_response.data[0]["offers"], [])

	def test_expired_offer_is_marked_before_asker_sees_it(self):
		offer = Offer.objects.create(
			vendor=self.vendor,
			question=self.question,
			status=Offer.STATUS_PENDING,
		)
		offer.expires_at = timezone.now() - timedelta(minutes=1)
		offer.save(update_fields=["expires_at"])

		asker_token = Token.objects.create(user=self.question.user)
		self.client.credentials(
			HTTP_AUTHORIZATION=f"Token {asker_token.key}"
		)
		response = self.client.get("/api/questions/")

		offer.refresh_from_db()
		self.assertEqual(offer.status, Offer.STATUS_EXPIRED)
		self.assertEqual(
			response.data[0]["offers"][0]["status"],
			Offer.STATUS_EXPIRED,
		)


class PublicVendorApiTests(APITestCase):
	def test_public_endpoints_only_expose_verified_vendors(self):
		verified_user = get_user_model().objects.create_user(
			username="verified-vendor",
			email="verified@example.com",
		)
		verified_vendor = Vendor.objects.create(
			user=verified_user,
			business_name="Verified Store",
			phone="0781234567",
			location="Kigali",
			category="Electronics",
			verification_status=Vendor.STATUS_VERIFIED,
		)
		first_offer = Offer.objects.create(
			vendor=verified_vendor,
			question=Question.objects.create(
				question="Was the service helpful?",
			),
			status=Offer.STATUS_ACCEPTED,
		)
		VendorRating.objects.create(
			offer=first_offer,
			rating=5,
			review="Helpful and responsive.",
		)
		second_offer = Offer.objects.create(
			vendor=verified_vendor,
			question=Question.objects.create(
				question="Would you recommend this store?",
			),
			status=Offer.STATUS_ACCEPTED,
		)
		VendorRating.objects.create(
			offer=second_offer,
			rating=3,
			review="Good selection.",
		)

		pending_user = get_user_model().objects.create_user(
			username="pending-vendor",
			email="pending@example.com",
		)
		pending_vendor = Vendor.objects.create(
			user=pending_user,
			business_name="Pending Store",
			phone="0787654321",
			location="Kigali",
			category="Food",
		)

		list_response = self.client.get("/api/vendors/")
		self.assertEqual(list_response.status_code, 200)
		self.assertEqual(
			[item["business_name"] for item in list_response.data],
			["Verified Store"],
		)
		self.assertEqual(list_response.data[0]["average_rating"], 4.0)
		self.assertEqual(list_response.data[0]["rating_count"], 2)

		detail_response = self.client.get(
			f"/api/vendors/{verified_vendor.id}/"
		)
		self.assertEqual(detail_response.status_code, 200)
		self.assertTrue(detail_response.data["is_verified"])
		self.assertEqual(
			detail_response.data["vendor_badge"],
			"Verified Vendor",
		)
		self.assertEqual(
			len(detail_response.data["reviews"]),
			2,
		)
		self.assertEqual(
			detail_response.data["reviews"][0]["review"],
			"Good selection.",
		)
		pending_detail_response = self.client.get(
			f"/api/vendors/{pending_vendor.id}/"
		)
		self.assertEqual(pending_detail_response.status_code, 404)


class OfferChatApiTests(APITestCase):
	def setUp(self):
		self.asker = get_user_model().objects.create_user(
			username="asker-chat",
			email="asker-chat@example.com",
			password="test-password",
		)
		self.asker_token = Token.objects.create(user=self.asker)

		self.vendor_user = get_user_model().objects.create_user(
			username="vendor-chat",
			email="vendor-chat@example.com",
			password="test-password",
		)
		self.vendor_token = Token.objects.create(user=self.vendor_user)
		Profile.objects.create(user=self.vendor_user, role="Vendor")

		self.vendor = Vendor.objects.create(
			user=self.vendor_user,
			business_name="Chat Kigali Tech",
			phone="0781112223",
			location="Kigali",
			category="Electronics",
			verification_status=Vendor.STATUS_VERIFIED,
		)

		self.question = Question.objects.create(
			user=self.asker,
			question="Need a smartphone urgently",
		)

		self.offer = Offer.objects.create(
			vendor=self.vendor,
			question=self.question,
			status=Offer.STATUS_ACCEPTED,
		)

		self.other_user = get_user_model().objects.create_user(
			username="outsider-user",
			email="outsider@example.com",
			password="test-password",
		)
		self.other_token = Token.objects.create(user=self.other_user)

	def test_asker_and_vendor_can_exchange_chat_messages(self):
		self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.asker_token.key}")
		send_res = self.client.post(
			f"/api/offers/{self.offer.id}/messages/",
			{"text": "Hello, when can I collect the phone?"},
			format="json",
		)
		self.assertEqual(send_res.status_code, 201)
		self.assertEqual(send_res.data["text"], "Hello, when can I collect the phone?")
		self.assertTrue(send_res.data["is_me"])

		self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.vendor_token.key}")
		reply_res = self.client.post(
			f"/api/offers/{self.offer.id}/messages/",
			{"text": "You can come to our store anytime today before 6 PM."},
			format="json",
		)
		self.assertEqual(reply_res.status_code, 201)
		self.assertTrue(reply_res.data["is_vendor"])

		list_res = self.client.get(f"/api/offers/{self.offer.id}/messages/")
		self.assertEqual(list_res.status_code, 200)
		self.assertEqual(len(list_res.data), 2)
		self.assertEqual(list_res.data[0]["sender_username"], "asker-chat")
		self.assertEqual(list_res.data[1]["sender_username"], "vendor-chat")

	def test_outsider_cannot_read_or_send_chat_messages(self):
		self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.other_token.key}")

		get_res = self.client.get(f"/api/offers/{self.offer.id}/messages/")
		post_res = self.client.post(
			f"/api/offers/{self.offer.id}/messages/",
			{"text": "Sneaking into chat"},
			format="json",
		)

		self.assertEqual(get_res.status_code, 403)
		self.assertEqual(post_res.status_code, 403)

	def test_chat_blocked_if_offer_is_not_accepted(self):
		self.offer.status = Offer.STATUS_PENDING
		self.offer.save()

		self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.asker_token.key}")

		get_res = self.client.get(f"/api/offers/{self.offer.id}/messages/")
		post_res = self.client.post(
			f"/api/offers/{self.offer.id}/messages/",
			{"text": "Trying to chat early"},
			format="json",
		)

		self.assertEqual(get_res.status_code, 400)
		self.assertEqual(post_res.status_code, 400)


class ProductApiTests(APITestCase):
	def setUp(self):
		self.vendor_user = get_user_model().objects.create_user(
			username="product-vendor",
			email="product-vendor@example.com",
			password="test-password",
		)
		self.token = Token.objects.create(user=self.vendor_user)
		Profile.objects.create(user=self.vendor_user, role="Vendor")

		self.vendor = Vendor.objects.create(
			user=self.vendor_user,
			business_name="Kigali Electronics Store",
			phone="0789998887",
			location="Remera",
			category="Electronics",
			verification_status=Vendor.STATUS_VERIFIED,
		)
		self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

	def test_vendor_can_add_and_list_products(self):
		add_res = self.client.post(
			"/api/vendor/products/",
			{
				"name": "Samsung 55-inch 4K Smart TV",
				"description": "Brand new sealed in box with 1 year warranty",
				"price_rwf": 450000,
			},
			format="json",
		)
		self.assertEqual(add_res.status_code, 201)
		self.assertEqual(add_res.data["name"], "Samsung 55-inch 4K Smart TV")
		self.assertEqual(add_res.data["price_rwf"], 450000)

		list_res = self.client.get("/api/vendor/products/")
		self.assertEqual(list_res.status_code, 200)
		self.assertEqual(len(list_res.data), 1)

	def test_vendor_can_attach_product_and_note_to_offer(self):
		product = Product.objects.create(
			vendor=self.vendor,
			name="LG 43-inch Smart TV",
			price_rwf=320000,
		)

		asker = get_user_model().objects.create_user(
			username="tv-asker",
			email="tv-asker@example.com",
		)
		question = Question.objects.create(
			user=asker,
			question="Looking for a TV near Remera",
		)

		offer_res = self.client.post(
			f"/api/questions/{question.id}/offers/",
			{
				"product_id": product.id,
				"note": "We can deliver to Remera today for 320,000 RWF!",
			},
			format="json",
		)

		self.assertEqual(offer_res.status_code, 201)
		self.assertEqual(offer_res.data["product"]["name"], "LG 43-inch Smart TV")
		self.assertEqual(offer_res.data["product"]["price_rwf"], 320000)
		self.assertEqual(
			offer_res.data["note"],
			"We can deliver to Remera today for 320,000 RWF!",
		)


