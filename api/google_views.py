
import os
import json
import firebase_admin

from firebase_admin import auth as firebase_auth, credentials
from django.conf import settings
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


# Initialize Firebase Admin SDK
if not firebase_admin._apps:
    firebase_credentials = os.environ.get("FIREBASE_SERVICE_ACCOUNT")

    if firebase_credentials:
        try:
            # Render: read credentials from environment variable
            cred_info = json.loads(firebase_credentials)
            cred = credentials.Certificate(cred_info)
        except (json.JSONDecodeError, ValueError) as exc:
            raise RuntimeError(
                "FIREBASE_SERVICE_ACCOUNT is not valid JSON. "
                "Check the environment variable in Render."
            ) from exc
    else:
        # Local development: use the private JSON file
        cred_path = settings.BASE_DIR / "firebase-service-account.json"

        if not cred_path.exists():
            raise RuntimeError(
                "Firebase credentials are missing. Set the "
                "FIREBASE_SERVICE_ACCOUNT environment variable or "
                "add firebase-service-account.json locally."
            )

        cred = credentials.Certificate(str(cred_path))

    firebase_admin.initialize_app(cred)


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

        token, _ = Token.objects.get_or_create(user=user)

        return Response({
            "token": token.key,
            "username": user.username,
            "email": user.email,
        })

    except Exception:
        # Do not expose internal authentication details to the client.
        return Response(
            {"error": "Invalid token or authentication failed."},
            status=401,
        )
