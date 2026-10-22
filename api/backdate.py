from datetime import timedelta
from django.utils import timezone
from django.contrib.auth.models import User
from django.apps import apps

Answer = apps.get_model("api", "Answer")
Profile = apps.get_model("api", "Profile")
Question = apps.get_model("api", "Question")

ange = User.objects.get(username="Ange")
a = Answer.objects.filter(user=ange).first()

if a is None:
    q = Question.objects.first()
    a = Answer.objects.create(
        question=q,
        user=ange,
        answer="Gas refill is 14000 for 6kg",
        price_rwf=14000,
        place_seen="Remera",
    )
    print("Created answer:", a.id)

a.price_rwf = 14000
a.place_seen = "Remera"
a.last_confirmed_at = timezone.now() - timedelta(days=40)
a.save()
print("Backdated answer:", a.id)

p = Profile.objects.get(user=ange)
p.points = 150
p.helper_level = "Trusted"
p.save()
print("Ange is now Trusted:", p.points, "points")