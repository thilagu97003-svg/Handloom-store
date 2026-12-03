from django.conf import settings
from django.db import IntegrityError
from django.db.models import Avg, Count
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .checkout_views import safe_mail
from .models import Order, Review


def reviewer_name(u):
    n = (getattr(u, "name", "") or "").strip()
    return n or u.email.split("@")[0]


class ReviewView(APIView):
    """GET  /api/reviews/?product_id=3  -> average, count, reviews (public)
       POST /api/reviews/ {order_id, product_id, rating, comment} -> only for delivered, paid orders of this user"""

    def get_permissions(self):
        return [AllowAny()] if self.request.method == "GET" else [IsAuthenticated()]

    def get(self, request):
        pid = str(request.query_params.get("product_id", ""))
        if not pid.isdigit():
            return Response({"error": "product_id is required"}, status=400)
        qs = Review.objects.filter(product_id=pid).select_related("user")
        agg = qs.aggregate(avg=Avg("rating"), n=Count("id"))
        return Response({
            "average": round(agg["avg"] or 0, 1),
            "count": agg["n"],
            "reviews": [{"id": r.id, "name": reviewer_name(r.user), "rating": r.rating,
                         "comment": r.comment, "created_at": r.created_at} for r in qs[:50]],
        })

    def post(self, request):
        try:
            rating = int(request.data.get("rating"))
        except (TypeError, ValueError):
            return Response({"error": "Please select a star rating"}, status=400)
        if not 1 <= rating <= 5:
            return Response({"error": "Rating must be between 1 and 5"}, status=400)
        comment = str(request.data.get("comment") or "").strip()
        if len(comment) > 1000:
            return Response({"error": "Review can be at most 1000 characters"}, status=400)

        order = Order.objects.filter(pk=request.data.get("order_id"), user=request.user,
                                     payment_status="paid", status="delivered").first()
        if not order:
            return Response({"error": "You can review only delivered orders"}, status=400)
        item = order.items.filter(product_id=request.data.get("product_id")).first()
        if not item:
            return Response({"error": "This product is not in that order"}, status=400)
        if Review.objects.filter(user=request.user, product_id=item.product_id).exists():
            return Response({"error": "You have already reviewed this product"}, status=400)

        try:
            r = Review.objects.create(user=request.user, product_id=item.product_id,
                                      order=order, rating=rating, comment=comment)
        except IntegrityError:
            return Response({"error": "You have already reviewed this product"}, status=400)

        stars = "★" * rating + "☆" * (5 - rating)
        safe_mail(
            f"Thank you for reviewing {item.name}",
            f"Hi {order.full_name},\n\n"
            f"Thank you for taking the time to review \"{item.name}\" from order #{order.id}.\n\n"
            f"Your rating: {stars} ({rating}/5)\n"
            + (f"Your review: {comment}\n" if comment else "")
            + "\nYour feedback helps other customers and helps our weavers improve.\n"
            "We hope to see you again soon!\n\n"
            f"- {settings.DEFAULT_FROM_EMAIL}",
            request.user.email)
        return Response({"id": r.id, "rating": r.rating, "comment": r.comment}, status=201)