
import os
import json
import firebase_admin

from firebase_admin import auth as firebase_auth, credentials
from django.conf import settings
from django.contrib.auth.models import User
from api.models import Profile
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


# Initialize Firebase Admin SDK safely so a missing credential doesn't crash the entire server
if not firebase_admin._apps:
    firebase_credentials = os.environ.get("FIREBASE_SERVICE_ACCOUNT")

    try:
        if firebase_credentials:
            cred_info = json.loads(firebase_credentials)
            cred = credentials.Certificate(cred_info)
            firebase_admin.initialize_app(cred)
        else:
            cred_path = settings.BASE_DIR / "firebase-service-account.json"
            if cred_path.exists():
                cred = credentials.Certificate(str(cred_path))
                firebase_admin.initialize_app(cred)
            else:
                print("WARNING: Firebase credentials not found. Google login will be disabled until FIREBASE_SERVICE_ACCOUNT is set.")
    except Exception as exc:
        print(f"WARNING: Failed to initialize Firebase Admin SDK: {exc}")


@api_view(["POST"])
@permission_classes([AllowAny])
def google_login(request):
    """Verify a Firebase ID token and return a DRF authentication token."""

    id_token = request.data.get("id_token")

    if not id_token:
        return Response(
            {"error": "Missing id_token"},
            status=400,
        )

    try:
        decoded = firebase_auth.verify_id_token(id_token)

        email = decoded.get("email", "").strip().lower()
        if not email:
            return Response(
                {"error": "Your Google account must have an email address."},
                status=400,
            )

        name_from_google = decoded.get("name", "")
        base_username = (
            "".join(name_from_google.lower().split())
            if name_from_google
            else email.split("@")[0]
        )

        # Reuse the account when the email already exists.
        user = User.objects.filter(email__iexact=email).first()

        if user is None:
            username = base_username
            counter = 1

            while User.objects.filter(username=username).exists():
                username = f"{base_username}{counter}"
                counter += 1

            user = User.objects.create_user(
                username=username,
                email=email,
            )

        elif not user.username:
            user.username = base_username
            user.save(update_fields=["username"])

        # Ensure Profile exists for this user so Navbar and features work seamlessly
        Profile.objects.get_or_create(user=user, defaults={"role": "Asker"})

        token, _ = Token.objects.get_or_create(user=user)

        return Response({
            "token": token.key,
            "username": user.username,
            "email": user.email,
        })

    except Exception as exc:
        print(f"ERROR in google_login: {exc}")
        return Response(
            {"error": f"Authentication failed on server: {str(exc)}"},
            status=401,
        )
