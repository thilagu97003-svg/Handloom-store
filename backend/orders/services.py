from decimal import Decimal
from django.utils import timezone
from core.models import SiteSetting
from store.serializers import primary_image_url
from .models import Coupon


def cart_totals(cart, request, coupon_code=None):
    """Single source of truth for cart/checkout/AI agent totals."""
    items = list(cart.items.select_related("product").prefetch_related("product__images"))
    subtotal = sum((i.product.final_price * i.quantity for i in items), Decimal(0))

    discount, applied, message = Decimal(0), None, ""
    if coupon_code:
        coupon = Coupon.objects.filter(code__iexact=coupon_code.strip()).first()
        if not coupon:
            message = "Invalid coupon code"
        else:
            ok, msg = coupon.validate_for(subtotal)
            if ok:
                applied, discount, message = coupon, coupon.discount_for(subtotal), "Coupon applied"
            else:
                message = msg

    s = SiteSetting.objects.first()
    after = subtotal - discount
    shipping = Decimal(0)
    if s and items and after < s.free_shipping_above:
        shipping = s.shipping_charge
    total = after + shipping

    return {
        "items": [{
            "id": i.id,
            "product_id": i.product.id,
            "name": i.product.name,
            "slug": i.product.slug,
            "price": float(i.product.final_price),
            "quantity": i.quantity,
            "stock": i.product.stock,
            "line_total": float(i.product.final_price * i.quantity),
            "image": primary_image_url(i.product, request),
        } for i in items],
        "subtotal": float(subtotal),
        "discount": float(discount),
        "shipping": float(shipping),
        "total": float(total),
        "coupon_code": applied.code if applied else None,
        "coupon_message": message,
        "_coupon": applied,   # used by checkout, removed before sending to client
    }


def public_totals(data):
    return {k: v for k, v in data.items() if k != "_coupon"}