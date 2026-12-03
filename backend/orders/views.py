from django.utils import timezone
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from store.models import Product
from .models import Cart, CartItem, Coupon, Offer
from .services import cart_totals, public_totals


def get_cart(user):
    return Cart.objects.get_or_create(user=user)[0]


class OfferList(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        today = timezone.localdate()
        qs = Offer.objects.filter(is_active=True, start_date__lte=today, end_date__gte=today)
        return Response([{
            "id": o.id, "title": o.title, "description": o.description,
            "discount_percent": o.discount_percent,
            "category": o.category.name if o.category else None,
            "banner": request.build_absolute_uri(o.banner.url) if o.banner else None,
            "end_date": o.end_date,
        } for o in qs])


class CouponList(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        now = timezone.now()
        qs = Coupon.objects.filter(is_active=True, valid_from__lte=now, valid_to__gte=now)
        return Response([{
            "code": c.code, "description": c.description,
            "discount_type": c.discount_type, "value": float(c.value),
            "min_order": float(c.min_order),
            "max_discount": float(c.max_discount) if c.max_discount else None,
            "valid_to": c.valid_to,
        } for c in qs if c.used_count < c.usage_limit])


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        data = cart_totals(get_cart(request.user), request, request.query_params.get("coupon"))
        return Response(public_totals(data))


class CartAddView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            qty = max(1, int(request.data.get("quantity", 1)))
        except (TypeError, ValueError):
            return Response({"error": "Invalid quantity"}, status=400)
        product = Product.objects.filter(id=request.data.get("product_id"), is_active=True).first()
        if not product:
            return Response({"error": "Product not found"}, status=404)
        cart = get_cart(request.user)
        item, _ = CartItem.objects.get_or_create(cart=cart, product=product, defaults={"quantity": 0})
        new_qty = item.quantity + qty
        if new_qty > product.stock:
            if item.quantity == 0:
                item.delete()
            return Response({"error": f"Only {product.stock} in stock"}, status=400)
        item.quantity = new_qty
        item.save()
        return Response(public_totals(cart_totals(cart, request, request.data.get("coupon"))))


class CartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        cart = get_cart(request.user)
        item = CartItem.objects.filter(pk=pk, cart=cart).select_related("product").first()
        if not item:
            return Response({"error": "Item not found"}, status=404)
        try:
            qty = int(request.data.get("quantity"))
        except (TypeError, ValueError):
            return Response({"error": "Invalid quantity"}, status=400)
        if qty < 1:
            item.delete()
        elif qty > item.product.stock:
            return Response({"error": f"Only {item.product.stock} in stock"}, status=400)
        else:
            item.quantity = qty
            item.save()
        return Response(public_totals(cart_totals(cart, request, request.data.get("coupon"))))

    def delete(self, request, pk):
        cart = get_cart(request.user)
        CartItem.objects.filter(pk=pk, cart=cart).delete()
        return Response(public_totals(cart_totals(cart, request, request.query_params.get("coupon"))))


class ApplyCouponView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = cart_totals(get_cart(request.user), request, request.data.get("code"))
        if not data["coupon_code"]:
            return Response({"error": data["coupon_message"] or "Invalid coupon"}, status=400)
        return Response(public_totals(data))
