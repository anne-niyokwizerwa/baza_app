import os
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Profile

class Command(BaseCommand):
    help = "Creates or updates an admin/moderator user from environment variables or defaults"

    def handle(self, *args, **options):
        username = os.environ.get("ADMIN_USERNAME", "admin")
        email = os.environ.get("ADMIN_EMAIL", "admin@baza.rw")
        password = os.environ.get("ADMIN_PASSWORD", "AdminBaza2026!")

        user, created = User.objects.get_or_create(
            username=username,
            defaults={"email": email}
        )

        user.email = email
        user.is_staff = True
        user.is_superuser = True

        # Only reset password if this is a newly created user OR if an explicit ADMIN_PASSWORD env var is supplied
        if created or os.environ.get("ADMIN_PASSWORD"):
            user.set_password(password)

        user.save()

        profile, _ = Profile.objects.get_or_create(user=user)
        profile.role = "Moderator"
        profile.save()

        if created:
            self.stdout.write(self.style.SUCCESS(f"Successfully created admin user: {username}"))
        else:
            self.stdout.write(self.style.SUCCESS(f"Admin user already exists ({username}), preserved existing password."))
