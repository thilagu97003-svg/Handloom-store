from django.db.models import Q
from django.db.models.functions import Coalesce
from rest_framework.generics import ListAPIView, RetrieveAPIView

from .models import Category, Product
from .serializers import CategorySerializer, ProductListSerializer, ProductDetailSerializer


class CategoryList(ListAPIView):
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    pagination_class = None


def base_products():
    return (Product.objects.filter(is_active=True, category__is_active=True)
            .select_related("category").prefetch_related("images"))


class ProductList(ListAPIView):
    """Filters: ?category=slug &search= &fabric= &min_price= &max_price= &featured=1
    &sort=price_asc|price_desc|newest"""
    serializer_class = ProductListSerializer
    pagination_class = None

    def get_queryset(self):
        p = self.request.query_params
        qs = base_products().annotate(eff_price=Coalesce("discount_price", "price"))
        if p.get("category"):
            qs = qs.filter(category__slug=p["category"])
        if p.get("search"):
            s = p["search"]
            qs = qs.filter(Q(name__icontains=s) | Q(fabric__icontains=s) |
                           Q(weave__icontains=s) | Q(description__icontains=s))
        if p.get("fabric"):
            qs = qs.filter(fabric__icontains=p["fabric"])
        try:
            if p.get("min_price"):
                qs = qs.filter(eff_price__gte=p["min_price"])
            if p.get("max_price"):
                qs = qs.filter(eff_price__lte=p["max_price"])
        except Exception:
            pass
        if p.get("featured") == "1":
            qs = qs.filter(is_featured=True)
        order = {"price_asc": "eff_price", "price_desc": "-eff_price"}.get(p.get("sort"), "-created_at")
        return qs.order_by(order)


class ProductDetail(RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return base_products()
