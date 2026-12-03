from rest_framework import serializers
from .models import Category, Product, ProductImage


def primary_image_url(product, request):
    img = next((i for i in product.images.all() if i.is_primary), None) or next(iter(product.images.all()), None)
    return request.build_absolute_uri(img.image.url) if img else None


class CategorySerializer(serializers.ModelSerializer):
    # "image" now = a real product photo from this category (featured/newest first).
    # Falls back to the image uploaded on the category in admin.
    image = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "image"]

    def get_image(self, obj):
        request = self.context["request"]
        products = (Product.objects.filter(category=obj, is_active=True)
                    .prefetch_related("images").order_by("-is_featured", "-created_at"))
        for p in products:
            url = primary_image_url(p, request)
            if url:
                return url
        return request.build_absolute_uri(obj.image.url) if obj.image else None


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "is_primary"]


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    final_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "category_name", "category_slug", "price",
                  "discount_price", "final_price", "stock", "fabric", "weave",
                  "color", "is_featured", "image"]

    def get_image(self, obj):
        return primary_image_url(obj, self.context["request"])


class ProductDetailSerializer(ProductListSerializer):
    images = ProductImageSerializer(many=True, read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "description", "gsm", "care_instructions", "images"]