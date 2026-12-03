import time
from decimal import Decimal

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import F, Value
from django.db.models.functions import Greatest
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from store.models import Product
from .models import CartItem, Coupon, Order, OrderItem, OrderTracking, Review
from .payments import PaymentError, create_gateway_order, provider, verify_signature
from .services import cart_totals
from .views import get_cart

REQUIRED = ["full_name", "phone", "line1", "city", "state", "pincode"]
LABELS = dict(Order.STATUS)


def money(x):
    return Decimal(str(round(x, 2)))


def order_data(o):
    items = list(o.items.all())
    reviewed = set(Review.objects.filter(
        user_id=o.user_id, product_id__in=[i.product_id for i in items]).values_list("product_id", flat=True))
    return {
        "id": o.id,
        "status": o.status,
        "status_label": LABELS.get(o.status, o.status),
        "payment_status": o.payment_status,
        "subtotal": float(o.subtotal), "discount": float(o.discount), "total": float(o.total),
        "coupon": o.coupon.code if o.coupon else None,
        "created_at": o.created_at,
        "full_name": o.full_name, "phone": o.phone, "address": o.address, "pincode": o.pincode,
        "courier_name": o.courier_name, "tracking_id": o.tracking_id,
        "items": [{"product_id": i.product_id, "reviewed": i.product_id in reviewed,
                   "name": i.name, "price": float(i.price), "quantity": i.quantity,
                   "line_total": float(i.price * i.quantity)} for i in items],
        "timeline": [{"status": t.status, "label": LABELS.get(t.status, t.status),
                      "note": t.note, "created_at": t.created_at} for t in o.timeline.all()],
    }


def safe_mail(subject, message, to):
    try:
        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [to])
    except Exception:
        pass


class CheckoutView(APIView):
    """Creates a pending order + Razorpay order. Stock/cart change only after payment."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        a = request.data.get("address") or {}
        missing = [f for f in REQUIRED if not str(a.get(f, "")).strip()]
        if missing:
            return Response({"error": f"Missing: {', '.join(missing)}"}, status=400)
        pin = str(a["pincode"]).strip()
        phone = "".join(ch for ch in str(a["phone"]) if ch.isdigit())
        if not (pin.isdigit() and len(pin) == 6):
            return Response({"error": "Enter a valid 6-digit pincode"}, status=400)
        if len(phone) < 10:
            return Response({"error": "Enter a valid phone number"}, status=400)

        code = request.data.get("coupon")
        data = cart_totals(get_cart(request.user), request, code)
        if not data["items"]:
            return Response({"error": "Your cart is empty"}, status=400)
        for i in data["items"]:
            if i["quantity"] > i["stock"]:
                return Response({"error": f"{i['name']}: only {i['stock']} left in stock"}, status=400)
        if code and not data["_coupon"]:
            return Response({"error": data["coupon_message"]}, status=400)

        amount = int(round(data["total"] * 100))
        if amount < 100:
            return Response({"error": "Order total is too low"}, status=400)
        try:
            rzp_id = create_gateway_order(amount, f"rcpt_{request.user.id}_{int(time.time())}")
        except PaymentError as e:
            return Response({"error": str(e)}, status=502)

        address = ", ".join(x for x in [a["line1"], a.get("line2", ""), a["city"], a["state"]] if str(x).strip())
        with transaction.atomic():
            order = Order.objects.create(
                user=request.user, full_name=a["full_name"].strip(), phone=phone,
                address=address, pincode=pin,
                subtotal=money(data["subtotal"]), discount=money(data["discount"]),
                total=money(data["total"]), coupon=data["_coupon"], razorpay_order_id=rzp_id)
            OrderItem.objects.bulk_create([
                OrderItem(order=order, product_id=i["product_id"], name=i["name"],
                          price=money(i["price"]), quantity=i["quantity"])
                for i in data["items"]])

        return Response({
            "order_id": order.id, "razorpay_order_id": rzp_id, "amount": amount,
            "currency": "INR", "provider": provider(),
            "key_id": settings.RAZORPAY_KEY_ID if provider() == "razorpay" else "",
            "name": request.user.first_name or request.user.email,
            "email": request.user.email, "contact": phone,
        })


class VerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        oid = request.data.get("razorpay_order_id")
        pid = request.data.get("razorpay_payment_id")
        sig = request.data.get("razorpay_signature")
        order = Order.objects.filter(user=request.user, razorpay_order_id=oid).first()
        if not order:
            return Response({"error": "Order not found"}, status=404)
        if order.payment_status == "paid":
            return Response(order_data(order))
        if not (pid and sig and verify_signature(oid, pid, sig)):
            order.payment_status = "failed"
            order.save(update_fields=["payment_status"])
            return Response({"error": "Payment verification failed"}, status=400)

        with transaction.atomic():
            order = Order.objects.select_for_update().get(pk=order.pk)
            if order.payment_status != "paid":
                order.payment_status = "paid"
                order.razorpay_payment_id = pid
                order.save(update_fields=["payment_status", "razorpay_payment_id"])
                for it in order.items.all():
                    Product.objects.filter(pk=it.product_id).update(
                        stock=Greatest(F("stock") - it.quantity, Value(0)))
                if order.coupon_id:
                    Coupon.objects.filter(pk=order.coupon_id).update(used_count=F("used_count") + 1)
                CartItem.objects.filter(cart__user=request.user).delete()
                OrderTracking.objects.create(order=order, status="placed",
                                             note="Order placed. Payment received.")
        safe_mail(
            f"Order #{order.id} confirmed",
            f"Hi {order.full_name},\n\nThank you for your order #{order.id}. "
            f"We received your payment of Rs.{order.total}.\n"
            f"We will update you as your order is packed and shipped.\n\n- {settings.DEFAULT_FROM_EMAIL}",
            request.user.email)
        return Response(order_data(order))


class MyOrdersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = (Order.objects.filter(user=request.user, payment_status="paid")
              .prefetch_related("items", "timeline").order_by("-created_at"))
        return Response([order_data(o) for o in qs])


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        o = (Order.objects.filter(pk=pk, user=request.user, payment_status="paid")
             .prefetch_related("items", "timeline").first())
        if not o:
            return Response({"error": "Order not found"}, status=404)
        return Response(order_data(o))