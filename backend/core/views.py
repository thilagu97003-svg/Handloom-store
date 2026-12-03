import re

from django.conf import settings
from django.core.mail import EmailMessage
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from django.http import Http404

from .models import SiteSetting, Banner, ContactMessage, Testimonial, BlogPost


class SiteSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSetting
        exclude = ["id"]


class SiteSettingView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        s = SiteSetting.objects.first() or SiteSetting()
        return Response(SiteSettingSerializer(s, context={"request": request}).data)


class BannerList(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response([{
            "id": b.id, "title": b.title, "subtitle": b.subtitle, "link": b.link,
            "image": request.build_absolute_uri(b.image.url),
        } for b in Banner.objects.filter(is_active=True)])


class ContactView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contact"

    def post(self, request):
        d = request.data
        # collapse line breaks/extra spaces in single-line fields (also blocks email header injection)
        name = " ".join(str(d.get("name") or "").split())
        email = str(d.get("email") or "").strip()
        subject = " ".join(str(d.get("subject") or "").split())
        message = str(d.get("message") or "").strip()
        phone = re.sub(r"\D", "", str(d.get("phone") or ""))
        if len(phone) == 12 and phone.startswith("91"):
            phone = phone[2:]
        if len(phone) == 11 and phone.startswith("0"):
            phone = phone[1:]

        if not (name and email and subject and message):
            return Response({"error": "Name, email, subject and message are required"}, status=400)
        if not (2 <= len(name) <= 60) or not any(c.isalpha() for c in name) or any(c.isdigit() for c in name):
            return Response({"error": "Enter a valid name (letters only, 2 to 60 characters)"}, status=400)
        try:
            serializers.EmailField().run_validation(email)
        except serializers.ValidationError:
            return Response({"error": "Enter a valid email"}, status=400)
        if phone and not re.fullmatch(r"[6-9]\d{9}", phone):
            return Response({"error": "Enter a valid 10-digit mobile number"}, status=400)
        if not (3 <= len(subject) <= 120):
            return Response({"error": "Subject must be 3 to 120 characters"}, status=400)
        if not (10 <= len(message) <= 1000):
            return Response({"error": "Message must be 10 to 1000 characters"}, status=400)

        msg = ContactMessage.objects.create(
            name=name, email=email, phone=phone,
            subject=subject, message=message)

        s = SiteSetting.objects.first()
        to = getattr(settings, "CONTACT_RECEIVER_EMAIL", None) or (s.contact_email if s else None)
        if to:
            try:
                EmailMessage(
                    subject=f"New Query from {name} - {subject}",
                    body=f"Name: {name}\nEmail: {email}\nPhone: {msg.phone}\n\n{message}",
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[to], reply_to=[email],
                ).send()
            except Exception:
                pass   # message is already saved in DB / admin panel

        # automatic acknowledgement mail to the customer
        store = (s.store_name if s else "") or "Handloom Crafts"
        try:
            EmailMessage(
                subject=f"We received your message: {subject[:80]}",
                body=(f"Hi {name},\n\n"
                      f"Thank you for contacting {store}. We have received your query and "
                      f"our team will reply to you within 24 to 48 hours.\n\n"
                      f"Your message\n"
                      f"Subject: {subject}\n"
                      f"{message}\n\n"
                      f"If you need anything urgent, just reply to this email.\n\n"
                      f"Warm regards,\n{store}"),
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[email], reply_to=[to or settings.DEFAULT_FROM_EMAIL],
            ).send()
        except Exception:
            pass
        return Response({"message": "Thank you! We will get back to you soon."}, status=201)


def _img(request, f):
    return request.build_absolute_uri(f.url) if f else None


def _post(request, b, full=False):
    d = {
        "id": b.id, "title": b.title, "slug": b.slug, "excerpt": b.excerpt,
        "image": _img(request, b.image), "author": b.author, "created_at": b.created_at,
        "read_minutes": max(1, round(len(b.content.split()) / 200)),
    }
    if full:
        d["content"] = b.content
    return d


class TestimonialList(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response([{"id": t.id, "name": t.name, "location": t.location,
                          "rating": t.rating, "text": t.text}
                         for t in Testimonial.objects.filter(is_active=True)])


class BlogList(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response([_post(request, b) for b in BlogPost.objects.filter(is_published=True)])


class BlogDetail(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        b = BlogPost.objects.filter(slug=slug, is_published=True).first()
        if not b:
            raise Http404
        return Response(_post(request, b, full=True))