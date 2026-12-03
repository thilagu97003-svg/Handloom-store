"""Run while the server is running:  python test_mock_flow.py
Tests: register -> login (OTP) -> cart -> coupon -> checkout -> mock pay -> verify -> orders."""
import sys

import requests

BASE = "http://127.0.0.1:8000/api"
EMAIL, PASSWORD = "testuser@example.com", "Test@12345"


def show(title, r):
    print(f"\n=== {title}  ->  HTTP {r.status_code}")
    try:
        print(r.json())
    except Exception:
        print(r.text[:300])
    return r


show("1. Register (400 'already registered' is fine on re-run)",
     requests.post(f"{BASE}/auth/register/", json={"email": EMAIL, "password": PASSWORD, "name": "Test User"}))

r = show("2. Login (OTP is printed in the SERVER terminal)",
         requests.post(f"{BASE}/auth/login/", json={"email": EMAIL, "password": PASSWORD}))
if r.status_code != 200:
    sys.exit("Login failed")

code = input("\nEnter the 6-digit OTP from the server terminal: ").strip()
r = show("3. Verify OTP", requests.post(f"{BASE}/auth/verify-otp/", json={"email": EMAIL, "code": code}))
if r.status_code != 200:
    sys.exit("OTP failed")
H = {"Authorization": f"Bearer {r.json()['access']}"}

products = requests.get(f"{BASE}/products/").json()
pid = products[0]["id"]
print(f"\nUsing product: {products[0]['name']} (id {pid}, Rs.{products[0]['final_price']})")

show("4. Add 2 to cart", requests.post(f"{BASE}/cart/add/", json={"product_id": pid, "quantity": 2}, headers=H))
show("5. Cart with coupon WELCOME10", requests.get(f"{BASE}/cart/?coupon=WELCOME10", headers=H))

r = show("6. Checkout", requests.post(f"{BASE}/orders/checkout/", headers=H, json={
    "coupon": "WELCOME10",
    "address": {"full_name": "Test User", "phone": "9876543210", "line1": "12 Main Street",
                "city": "Virudhunagar", "state": "Tamil Nadu", "pincode": "626001"}}))
if r.status_code != 200:
    sys.exit("Checkout failed")
oid = r.json()["razorpay_order_id"]

show("7. Pay with DECLINED test card (should fail)", requests.post(f"{BASE}/orders/mock-pay/", headers=H, json={
    "razorpay_order_id": oid, "method": "card", "card_number": "4000 0000 0000 0002",
    "expiry": "12/30", "cvv": "123"}))

r = show("8. Pay with SUCCESS test card", requests.post(f"{BASE}/orders/mock-pay/", headers=H, json={
    "razorpay_order_id": oid, "method": "card", "card_number": "4111 1111 1111 1111",
    "expiry": "12/30", "cvv": "123"}))
if not r.json().get("success"):
    sys.exit("Mock payment failed")

show("9. Verify payment (marks order Paid)", requests.post(f"{BASE}/orders/verify-payment/", headers=H, json={
    k: r.json()[k] for k in ("razorpay_order_id", "razorpay_payment_id", "razorpay_signature")}))
show("10. My orders", requests.get(f"{BASE}/orders/", headers=H))
print("\nDone. Check http://127.0.0.1:8000/admin -> Orders to see the order.")