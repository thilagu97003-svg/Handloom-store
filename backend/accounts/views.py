import os
import requests
import json
import urllib.error
import urllib.request
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import LoginOTP

User = get_user_model()


def user_data(u):
    return {
        "id": u.id,
        "email": u.email,
        "name": u.first_name or u.username,
        "phone": u.phone,
        "is_staff": u.is_staff,
    }


def send_otp_email(user, code):
    subject = "Your login verification code"
    text_body = (
        f"Hi {user.first_name or user.username},\n\n"
        f"Your verification code is {code}.\n"
        f"It is valid for 5 minutes. Do not share it with anyone.\n"
    )
    brevo_key = (os.environ.get("BREVO_API_KEY") or "").strip()
    sender_email = (
        os.environ.get("BREVO_SENDER_EMAIL")
        or os.environ.get("EMAIL_HOST_USER")
        or "thilagu97003@gmail.com"
    ).strip()

    if brevo_key:
        payload = json.dumps({
            "sender": {"name": "Handloom Crafts", "email": sender_email},
            "to": [{"email": user.email, "name": user.first_name or user.username}],
            "subject": subject,
            "textContent": text_body,
        }).encode("utf-8")

        req = urllib.request.Request(
            "https://api.brevo.com/v3/smtp/email",
            data=payload,
            headers={
                "api-key": brevo_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                print("BREVO SUCCESS:", resp.status, resp.read().decode("utf-8"))
                return
        except urllib.error.HTTPError as e:
            print("BREVO HTTP ERROR:", e.code, e.read().decode("utf-8"))
            raise

    send_mail(
        subject=subject,
        message=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
    )


class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        d = request.data
        email = (d.get("email") or "").strip().lower()
        password = d.get("password") or ""
        name = (d.get("name") or "").strip()
        if not email or not password:
            return Response({"error": "Email and password are required"}, status=400)
        if User.objects.filter(email=email).exists():
            return Response({"error": "Email already registered"}, status=400)
        try:
            validate_password(password)
        except ValidationError as e:
            return Response({"error": " ".join(e.messages)}, status=400)
        user = User.objects.create_user(
            username=email, email=email, password=password,
            first_name=name, phone=d.get("phone", ""),
        )
        return Response({"message": "Registered. Please login."}, status=201)


class LoginView(APIView):
    """Step 1: email + password -> OTP mailed."""
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        password = request.data.get("password") or ""
        user = authenticate(request, username=email, password=password)
        if not user:
            return Response({"error": "Invalid email or password"}, status=400)
        code = LoginOTP.create_for(user)
        send_otp_email(user, code)
        return Response({"otp_required": True, "email": user.email})


class ResendOTPView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        user = User.objects.filter(email=email).first()
        if user:
            send_otp_email(user, LoginOTP.create_for(user))
        # same response either way (does not reveal if email exists)
        return Response({"message": "If the account exists, a new code was sent."})


class VerifyOTPView(APIView):
    """Step 2: OTP -> JWT tokens."""
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        email = (request.data.get("email") or "").strip().lower()
        code = str(request.data.get("code") or "").strip()
        user = User.objects.filter(email=email).first()
        otp = (
            LoginOTP.objects.filter(user=user, is_used=False).order_by("-created_at").first()
            if user else None
        )
        if not otp or not otp.verify(code):
            return Response({"error": "Invalid or expired code"}, status=400)
        refresh = RefreshToken.for_user(user)
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": user_data(user),
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh")).blacklist()
        except TokenError:
            pass
        return Response({"message": "Logged out"})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(user_data(request.user))
