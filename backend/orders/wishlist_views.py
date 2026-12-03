from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from store.models import Product
from store.serializers import ProductListSerializer
from .models import Wishlist


class WishlistView(APIView):
    """GET /api/wishlist/ -> list of the user's wishlist products (same shape as /api/products/)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        rows = (Wishlist.objects.filter(user=request.user, product__is_active=True)
                .select_related("product__category").prefetch_related("product__images")
                .order_by("-id"))
        data = ProductListSerializer([w.product for w in rows], many=True,
                                     context={"request": request}).data
        return Response(data)


class WishlistToggleView(APIView):
    """POST /api/wishlist/toggle/ {"product_id": 3} -> adds, or removes if already there."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        product = Product.objects.filter(id=request.data.get("product_id"), is_active=True).first()
        if not product:
            return Response({"error": "Product not found"}, status=404)
        _, created = Wishlist.objects.get_or_create(user=request.user, product=product)
        if not created:
            Wishlist.objects.filter(user=request.user, product=product).delete()
        return Response({"wishlisted": created, "product_id": product.id})