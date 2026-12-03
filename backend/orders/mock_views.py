import uuid

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Order
from .payments import mock_charge, provider, sign


class MockPayView(APIView):
    """Test-mode bank. Only works when PAYMENT_PROVIDER=mock.
    On success returns the same fields Razorpay's popup returns, then the
    frontend calls /api/orders/verify-payment/ exactly like the real flow."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if provider() != "mock":
            return Response({"error": "Mock gateway is disabled"}, status=404)
        oid = request.data.get("razorpay_order_id")
        order = Order.objects.filter(user=request.user, razorpay_order_id=oid).first()
        if not order:
            return Response({"error": "Order not found"}, status=404)
        if order.payment_status == "paid":
            return Response({"success": False, "error": "Order is already paid"})
        ok, message = mock_charge(request.data.get("method"), request.data)
        if not ok:
            return Response({"success": False, "error": message})   # order stays pending -> retry
        pid = f"mock_pay_{uuid.uuid4().hex[:14]}"
        return Response({
            "success": True, "message": message,
            "razorpay_order_id": oid, "razorpay_payment_id": pid,
            "razorpay_signature": sign(oid, pid),
        })