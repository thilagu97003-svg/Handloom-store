import uuid

from django.conf import settings
from django.db import transaction
from django.db.models import F, Value
from django.db.models.functions import Greatest
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from store.models import Product
from .checkout_views import safe_mail
from .models import Coupon, Order, OrderTracking
from .payments import provider

CANCELLABLE = ("placed", "packed")   # shipped-ku apram cancel illa


def issue_refund(order):
    """Returns (refund_id, refund_status).
    Mock orders -> instant fake refund. Real Razorpay -> refund API (status 'initiated')."""
    pid = order.razorpay_payment_id or ""
    if provider() == "mock" or pid.startswith("mock_pay_"):
        return f"mock_rfnd_{uuid.uuid4().hex[:14]}", "refunded"

    import razorpay  # pip install razorpay (real keys vandha mattum thevai)
    client = razorpay.Client(auth=(
        getattr(settings, "RAZORPAY_KEY_ID", ""),
        getattr(settings, "RAZORPAY_KEY_SECRET", ""),
    ))
    res = client.payment.refund(pid, {
        "amount": int(order.total * 100),           # paise
        "speed": "normal",
        "notes": {"order_id": str(order.id), "reason": (order.cancel_reason or "")[:200]},
    })
    return res["id"], "initiated"


def process_cancellation(order, reason):
    """Cancel + refund + restore stock/coupon + timeline entry.
    Caller must hold a row lock (select_for_update) inside transaction.atomic().
    Returns (timeline_note, short_message)."""
    was_paid = order.payment_status == "paid"
    order.status = "cancelled"
    order.cancel_reason = reason[:200]
    order.cancelled_at = timezone.now()

    if was_paid:
        order.refund_amount = order.total
        try:
            order.refund_id, order.refund_status = issue_refund(order)
        except Exception:
            order.refund_status = "failed"      # admin-la "Retry refund" action use pannalam

        if order.refund_status == "failed":
            note = "Order cancelled. Your refund is being processed manually by our team."
            message = "Order cancelled. Our team will process your refund shortly."
        else:
            note = (f"Order cancelled. Refund of Rs.{order.refund_amount} initiated to your original "
                    f"payment method (Ref: {order.refund_id}). It takes 5-7 working days.")
            message = f"Order cancelled. Refund of Rs.{order.refund_amount} initiated (5-7 working days)."

        # stock thirumba add (payment-ku apram thaan kuraiyum, adhanaala paid orders-ku mattum)
        for it in order.items.all():
            Product.objects.filter(pk=it.product_id).update(stock=F("stock") + it.quantity)
        # coupon use thirumba kuraikkalam
        if order.coupon_id:
            Coupon.objects.filter(pk=order.coupon_id).update(
                used_count=Greatest(F("used_count") - 1, Value(0)))
    else:
        note = "Order cancelled. No payment was received, so no refund is needed."
        message = "Order cancelled."

    order.save()
    OrderTracking.objects.create(order=order, status="cancelled", note=note[:255])
    return note, message


def send_cancel_mail(order, note):
    safe_mail(
        f"Order #{order.id} cancelled - Handloom Crafts",
        f"Hi {order.full_name},\n\n{note}\n\n"
        f"If you have any questions, just reply to this email.\n\nHandloom Crafts",
        order.user.email,
    )


class CancelOrderView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        reason = (request.data.get("reason") or "").strip()[:200]
        if len(reason) < 3:
            return Response({"error": "Please select a cancellation reason"}, status=400)

        with transaction.atomic():
            order = Order.objects.select_for_update().filter(pk=pk, user=request.user).first()
            if not order:
                return Response({"error": "Order not found"}, status=404)
            if order.status == "cancelled":
                return Response({"error": "This order is already cancelled"}, status=400)
            if order.status not in CANCELLABLE:
                return Response(
                    {"error": "This order has already been shipped and can no longer be cancelled. "
                              "Please see our refund policy or contact us."},
                    status=400,
                )
            note, message = process_cancellation(order, reason)

        send_cancel_mail(order, note)
        return Response({
            "success": True,
            "message": message,
            "refund_status": order.refund_status,
            "refund_amount": str(order.refund_amount),
            "refund_id": order.refund_id,
        })