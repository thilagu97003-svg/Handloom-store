"""Payment helpers. PAYMENT_PROVIDER = "mock" (default, no signup needed) or "razorpay".
Both providers use the same flow: create order -> pay -> signed result -> verify."""
import hashlib
import hmac
import re
import uuid

import requests
from django.conf import settings


class PaymentError(Exception):
    pass


def provider():
    return getattr(settings, "PAYMENT_PROVIDER", "mock")


def razorpay_configured():
    return bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)


def _secret():
    # mock mode signs with the Django SECRET_KEY, razorpay mode with the Razorpay secret
    return settings.SECRET_KEY if provider() == "mock" else settings.RAZORPAY_KEY_SECRET


def create_gateway_order(amount_paise, receipt):
    if provider() == "mock":
        return f"mock_order_{uuid.uuid4().hex[:14]}"
    if not razorpay_configured():
        raise PaymentError("Payment gateway is not configured yet")
    try:
        r = requests.post(
            "https://api.razorpay.com/v1/orders",
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
            json={"amount": amount_paise, "currency": "INR", "receipt": receipt},
            timeout=15,
        )
    except requests.RequestException:
        raise PaymentError("Could not reach the payment gateway. Please try again.")
    if r.status_code != 200:
        raise PaymentError("Payment gateway rejected the request")
    return r.json()["id"]


create_razorpay_order = create_gateway_order   # keeps old imports working


def sign(order_id, payment_id):
    return hmac.new(_secret().encode(), f"{order_id}|{payment_id}".encode(), hashlib.sha256).hexdigest()


def verify_signature(order_id, payment_id, signature):
    return hmac.compare_digest(sign(order_id, payment_id), signature or "")


def mock_charge(method, d):
    """Simulates a bank. Returns (success, message). Test credentials only."""
    if method == "card":
        num = "".join(c for c in str(d.get("card_number", "")) if c.isdigit())
        if not re.fullmatch(r"\d{2}/\d{2}", str(d.get("expiry", "")).strip()):
            return False, "Enter expiry as MM/YY"
        if not re.fullmatch(r"\d{3,4}", str(d.get("cvv", "")).strip()):
            return False, "Enter a valid CVV"
        if num == "4111111111111111":
            return True, "Payment successful"
        if num == "4000000000000002":
            return False, "Card declined by the bank (test card)"
        return False, "Not a test card. Use 4111 1111 1111 1111"
    if method == "upi":
        upi = str(d.get("upi_id", "")).strip().lower()
        if upi == "success@test":
            return True, "Payment successful"
        if upi == "fail@test":
            return False, "UPI payment failed (test)"
        return False, "Use success@test or fail@test"
    if method == "netbanking":
        bank = str(d.get("bank", "")).strip()
        if not bank:
            return False, "Select a bank"
        if bank == "FAIL":
            return False, "Bank server error (test failing bank)"
        return True, "Payment successful"
    return False, "Choose a payment method"