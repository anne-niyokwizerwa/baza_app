import firebase_admin
from firebase_admin import auth as firebase_auth, credentials
from django.conf import settings
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

# Initialise Firebase Admin SDK if not already initialized
if not firebase_admin._apps:
    cred_path = str(settings.BASE_DIR / 'firebase-service-account.json')
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred)

@api_view(["POST"])
@permission_classes([AllowAny])
def google_login(request):
    """Verify Firebase ID token and return a DRF token for the user."""
    id_token = request.data.get("id_token")
    if not id_token:
        return Response({"error": "Missing id_token"}, status=400)
    try:
        decoded = firebase_auth.verify_id_token(id_token)
        uid = decoded.get("uid")
        email = decoded.get("email", "")
        # Try to get the name from Google, otherwise use the email prefix
        name_from_google = decoded.get("name", "")
        username = name_from_google.replace(" ", "").lower() if name_from_google else email.split("@")[0]
        # Ensure the username is unique (in case two people have the same name)
        base_username = username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1
        # Retrieve existing user by email or create a new one
        user = User.objects.filter(email=email).first()
        if not user:
            user = User.objects.create(username=username, email=email)
        else:
            # Update username if it was previously a placeholder uid
            if not user.username or user.username == uid:
                user.username = username
                user.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "username": user.username, "email": user.email})
    except Exception as e:
        return Response({"error": f"Invalid token: {str(e)}"}, status=401)
