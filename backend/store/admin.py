from django.contrib import admin
from .models import Category, Product, ProductImage


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 2


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "discount_price", "stock", "is_featured", "is_active")
    list_filter = ("category", "is_featured", "is_active", "fabric")
    search_fields = ("name", "fabric", "weave")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductImageInline]
