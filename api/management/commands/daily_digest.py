from django.core.management.base import BaseCommand
from django.core.mail import send_mail
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from django.conf import settings

from api.models import Question, Vendor


class Command(BaseCommand):
    help = "Send daily digests to helpers and vendors."

    def handle(self, *args, **options):
        since = timezone.now() - timedelta(days=1)
        sent_count = 0

        # 1. Notify users about new questions
        users = User.objects.exclude(email="")
        for user in users:
            recent_questions = Question.objects.filter(
                created_at__gte=since
            ).exclude(user=user).order_by("-created_at")[:5]

            if not recent_questions:
                continue

            subject = f"Baza · {recent_questions.count()} new questions today"
            lines = [
                f"Hi {user.username},",
                "",
                f"There are {recent_questions.count()} new questions on Baza.",
                "",
            ]
            for q in recent_questions:
                lines.append(f"  • {q.question}")
                lines.append(f"    ({q.category} · {q.area})")
                lines.append("")

            lines.append("— Baza")
            body = "\n".join(lines)

            try:
                send_mail(
                    subject,
                    body,
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                    fail_silently=True,
                )
                sent_count += 1
            except Exception:
                pass

        # 2. Notify vendors about matching questions
        vendors = Vendor.objects.filter(
            verification_status="Verified Vendor"
        ).select_related("user")

        for vendor in vendors:
            if not vendor.user.email:
                continue

            matching = Question.objects.filter(
                created_at__gte=since,
                category__iexact=vendor.category,
                offers_allowed=True,
            ).exclude(user=vendor.user).order_by("-created_at")[:5]

            if not matching:
                continue

            subject = f"Baza · {matching.count()} new buyer questions today"
            lines = [
                f"Hi {vendor.business_name},",
                "",
                f"{matching.count()} new questions match your category.",
                "Send an offer → /vendor-dashboard",
                "",
            ]
            for q in matching:
                lines.append(f"  • {q.question} ({q.area})")

            lines.append("")
            lines.append("— Baza")
            body = "\n".join(lines)

            try:
                send_mail(
                    subject,
                    body,
                    settings.DEFAULT_FROM_EMAIL,
                    [vendor.user.email],
                    fail_silently=True,
                )
                sent_count += 1
            except Exception:
                pass

        self.stdout.write(
            self.style.SUCCESS(f"Daily digest sent. {sent_count} emails.")
        )