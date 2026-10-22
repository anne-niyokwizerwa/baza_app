from datetime import timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone
from rest_framework.authtoken.models import Token

from api.models import Answer, Offer, PricePoint, Profile, Question, Vendor


SEED = [
    {
        "question": "How much is a gas refill in Remera these days?",
        "category": "Prices",
        "area": "Kimironko",
        "hours_ago": 5,
        "offers_allowed": True,
        "status": "Open",
    },
    {
        "question": "1-bedroom furnished apartment in Kacyiru — what's normal rent?",
        "category": "Housing",
        "area": "Kacyiru",
        "hours_ago": 10,
        "offers_allowed": True,
        "status": "Open",
    },
    {
        "question": "Where can I buy an iPhone 15, 128GB at a fair price?",
        "category": "Where to buy",
        "area": "Remera",
        "days_ago": 1,
        "offers_allowed": True,
        "status": "Answered",
        "custom_answers": [
            {
                "answer": "Check Remera commercial centre, specifically behind the main bus park. Several legit shops sell 128GB around 950,000–1,050,000 RWF with 1 year warranty.",
                "price_rwf": 980000,
                "place_seen": "Remera commercial centre",
            },
            {
                "answer": "Simba Supermarket electronics section in town or MTN service center has official sealed units with AppleCare.",
                "price_rwf": 1050000,
                "place_seen": "Simba Supermarket town",
            },
            {
                "answer": "Can also check shops in town near Downtown plaza. Make sure you check the battery health and IMEI before leaving.",
                "price_rwf": 960000,
                "place_seen": "Downtown Plaza, Kigali",
            },
            {
                "answer": "We have brand new sealed iPhone 15 units with receipt and testing on spot at Remera Phone Hub!",
                "price_rwf": 970000,
                "place_seen": "Remera Phone Hub",
            },
        ],
    },
    {
        "question": "Fair moto price from Kimironko to town?",
        "category": "Transport",
        "area": "Kimironko",
        "days_ago": 3,
        "status": "Resolved",
        "offers_allowed": False,
        "custom_answers": [
            {
                "answer": "Standard daytime moto from Kimironko taxi park to town is 1,200 to 1,500 RWF. During evening rush hour they often ask 1,800 RWF.",
                "price_rwf": 1500,
                "place_seen": "Kimironko to Town route",
                "is_best": True,
            }
        ],
    },
    {
        "question": "How much should 1 kg of avocados cost at Kimironko market?",
        "category": "Prices",
        "area": "Kimironko",
        "days_ago": 5,
        "status": "Answered",
        "offers_allowed": False,
        "custom_answers": [
            {
                "answer": "Usually 600–800 RWF for large ripe ones if you walk inside the market stalls instead of buying at the main gate.",
                "price_rwf": 700,
                "place_seen": "Kimironko indoor market",
                "is_best": True,
            }
        ],
    },
    {
        "question": "How much is a used iPhone 13, 128GB in Remera?",
        "category": "Prices",
        "area": "Remera",
        "days_ago": 7,
        "answer": "In Remera shops last week, 128GB iPhone 13 was around 380,000–420,000 RWF depending on battery health.",
        "price_rwf": 400000,
        "place_seen": "Remera, near the stadium",
    },
    {
        "question": "Where can I buy a MTN SIM and register MoMo as a newcomer?",
        "category": "How to…",
        "area": "Kigali-wide",
        "answer": "Buy the SIM at any MTN shop with your passport. MoMo registration needs the same ID. Kigali Heights and Kimironko shops are usually quick.",
        "price_rwf": 1000,
        "place_seen": "MTN shop, Kigali Heights",
    },
    {
        "question": "What should a moto from Remera to town cost?",
        "category": "Transport",
        "area": "Remera",
        "answer": "A moto from Remera to town is usually 1,500–2,000 RWF. Agree the price before you sit, especially at night.",
        "price_rwf": 1800,
        "place_seen": "Remera taxi park",
    },
    {
        "question": "Fair price for 1kg of tomatoes at Kimironko market?",
        "category": "Prices",
        "area": "Kimironko",
        "answer": "This morning tomatoes were 800–1,000 RWF per kilo if you walk inside the market, not the first stall.",
        "price_rwf": 900,
        "place_seen": "Kimironko market",
    },
    {
        "question": "Where do I get a cheap lunch near Kacyiru NGOs?",
        "category": "Where to buy",
        "area": "Kacyiru",
        "answer": "Local places behind the petrol station serve rice, beans and meat for about 2,000–3,000 RWF. Avoid hotel buffets if you want a local price.",
        "price_rwf": 2500,
        "place_seen": "Kacyiru, near KG 7",
    },
    {
        "question": "How do I get from Kigali airport to town without being overcharged?",
        "category": "Transport",
        "area": "Kanombe",
        "answer": "Yego cab or a metered taxi is safer. Airport to town is often 10,000–15,000 RWF. Ignore anyone who quotes 30,000 RWF at arrivals.",
        "price_rwf": 12000,
        "place_seen": "Kigali International Airport",
    },
    {
        "question": "Typical rent for a one-bedroom in Kimihurura?",
        "category": "Housing",
        "area": "Kimihurura",
        "answer": "A simple one-bedroom is often 250,000–400,000 RWF a month. Furnished apartments for expats go much higher. Ask if water and Wi-Fi are included.",
        "price_rwf": 300000,
        "place_seen": "Kimihurura listings / agents",
    },
    {
        "question": "Who can fix a leaking tap in Nyamirambo this week?",
        "category": "Services",
        "area": "Nyamirambo",
        "answer": "Local plumbers in Nyamirambo usually charge 5,000–10,000 RWF for a simple tap. Buy the spare part yourself at the hardware shop.",
        "price_rwf": 8000,
        "place_seen": "Nyamirambo hardware shops",
    },
]


class Command(BaseCommand):
    help = "Seed demo Kigali questions, helpers, and a verified vendor."

    def handle(self, *args, **options):
        password = "baza1234"

        def user(username, email, role, extra=None):
            account, created = User.objects.get_or_create(
                username=username,
                defaults={"email": email},
            )
            account.set_password(password)
            account.email = email
            if role == "Moderator":
                account.is_staff = True
            account.save()
            profile, _ = Profile.objects.get_or_create(user=account, defaults={"role": role})
            profile.role = role
            if extra:
                for key, value in extra.items():
                    setattr(profile, key, value)
            profile.save()
            Token.objects.get_or_create(user=account)
            return account

        asker = user("anne", "anne@baza.rw", "Asker", {"full_name": "Anne", "location": "Remera"})
        helper = user(
            "jean",
            "jean@baza.rw",
            "Helper",
            {"full_name": "Jean Uwimana", "points": 120, "location": "Kimironko"},
        )
        vendor_user = user(
            "kigali_phones",
            "phones@baza.rw",
            "Vendor",
            {"full_name": "Aline Mukamana", "phone": "0781234567"},
        )
        user("moderator", "mod@baza.rw", "Moderator", {"full_name": "Baza Moderator"})

        vendor, _ = Vendor.objects.get_or_create(
            user=vendor_user,
            defaults={
                "business_name": "Remera Phone Hub",
                "description": "Used and new phones, checked batteries, 7-day return.",
                "phone": "0781234567",
                "location": "Remera",
                "category": "Electronics",
                "services": "iPhones, Androids, repairs",
                "verification_status": Vendor.STATUS_VERIFIED,
                "plan": Vendor.PLAN_BASIC,
            },
        )
        vendor.verification_status = Vendor.STATUS_VERIFIED
        vendor.plan = Vendor.PLAN_BASIC
        vendor.save()

        for item in SEED:
            status = item.get("status", Question.STATUS_ANSWERED)
            offers_allowed = item.get("offers_allowed", True)
            question, _ = Question.objects.get_or_create(
                question=item["question"],
                defaults={
                    "user": asker if "iPhone" in item["question"] else helper,
                    "category": item["category"],
                    "area": item["area"],
                    "language": "English",
                    "status": status,
                    "offers_allowed": offers_allowed,
                },
            )
            question.status = status
            question.offers_allowed = offers_allowed
            question.save()

            if "hours_ago" in item:
                target_time = timezone.now() - timedelta(hours=item["hours_ago"])
                Question.objects.filter(id=question.id).update(created_at=target_time)
            elif "days_ago" in item:
                target_time = timezone.now() - timedelta(days=item["days_ago"])
                Question.objects.filter(id=question.id).update(created_at=target_time)

            if "custom_answers" in item:
                for c_ans in item["custom_answers"]:
                    ans_obj, c_created = Answer.objects.get_or_create(
                        question=question,
                        answer=c_ans["answer"],
                        defaults={
                            "user": helper,
                            "price_rwf": c_ans.get("price_rwf"),
                            "place_seen": c_ans.get("place_seen", ""),
                            "last_confirmed_at": timezone.now(),
                            "upvotes": 2,
                            "is_best": c_ans.get("is_best", False),
                        },
                    )
                    if c_ans.get("price_rwf") and c_created:
                        PricePoint.objects.get_or_create(
                            item=item["question"][:200],
                            area=item["area"],
                            price_rwf=c_ans["price_rwf"],
                            source_answer=ans_obj,
                        )
            elif "answer" in item:
                answer, created = Answer.objects.get_or_create(
                    question=question,
                    answer=item["answer"],
                    defaults={
                        "user": helper,
                        "price_rwf": item.get("price_rwf"),
                        "place_seen": item.get("place_seen", ""),
                        "last_confirmed_at": timezone.now(),
                        "upvotes": 3,
                    },
                )
                if created and item.get("price_rwf"):
                    PricePoint.objects.get_or_create(
                        item=item["question"][:200],
                        area=item["area"],
                        price_rwf=item["price_rwf"],
                        source_answer=answer,
                    )

        phone_q = Question.objects.get(question__startswith="How much is a used iPhone")
        offer, _ = Offer.objects.get_or_create(
            vendor=vendor,
            question=phone_q,
            defaults={
                "note": "I have a clean 128GB iPhone 13 for 395,000 RWF. You can test it in the shop.",
                "price_rwf": 395000,
                "status": Offer.STATUS_ACCEPTED,
                "accepted_at": timezone.now() - timedelta(days=4),
            },
        )
        offer.status = Offer.STATUS_ACCEPTED
        offer.accepted_at = timezone.now() - timedelta(days=4)
        offer.note = "I have a clean 128GB iPhone 13 for 395,000 RWF. You can test it in the shop."
        offer.price_rwf = 395000
        offer.save()

        self.stdout.write(self.style.SUCCESS(
            "Seeded Baza demo data. Logins: anne / jean / kigali_phones / moderator  password: baza1234"
        ))
