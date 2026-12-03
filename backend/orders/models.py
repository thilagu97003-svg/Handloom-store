from decimal import Decimal
from django.conf import settings
from django.db import models
from django.utils import timezone
from store.models import Product, Category

User = settings.AUTH_USER_MODEL


class Coupon(models.Model):
    PERCENT, FLAT = "percent", "flat"
    code = models.CharField(max_length=30, unique=True)
    description = models.CharField(max_length=255, blank=True)
    discount_type = models.CharField(max_length=10, choices=[(PERCENT, "Percent"), (FLAT, "Flat")])
    value = models.DecimalField(max_digits=8, decimal_places=2)
    min_order = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    max_discount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    valid_from = models.DateTimeField()
    valid_to = models.DateTimeField()
    usage_limit = models.PositiveIntegerField(default=100)
    used_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    def validate_for(self, subtotal):
        """Returns (ok, message)."""
        now = timezone.now()
        if not self.is_active or not (self.valid_from <= now <= self.valid_to):
            return False, "Coupon expired or inactive"
        if self.used_count >= self.usage_limit:
            return False, "Coupon usage limit reached"
        if subtotal < self.min_order:
            return False, f"Minimum order Rs.{self.min_order} required"
        return True, "Applied"

    def discount_for(self, subtotal):
        if self.discount_type == self.PERCENT:
            d = subtotal * self.value / Decimal(100)
            if self.max_discount:
                d = min(d, self.max_discount)
        else:
            d = self.value
        return min(d, subtotal)

    def __str__(self):
        return self.code


class Offer(models.Model):
    """Festival / category offers shown on site and known to the AI agent."""
    title = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    discount_percent = models.PositiveIntegerField(default=0)
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL)
    banner = models.ImageField(upload_to="offers/", blank=True)
    start_date = models.DateField()
    end_date = models.DateField()
    is_active = models.BooleanField(default=True)


class Cart(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="cart")


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        unique_together = ("cart", "product")


class Wishlist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wishlist")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)

    class Meta:
        unique_together = ("user", "product")


class Order(models.Model):
    STATUS = [
        ("placed", "Order Placed"), ("packed", "Packed"), ("shipped", "Shipped"),
        ("out_for_delivery", "Out for Delivery"), ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]
    PAYMENT = [("pending", "Pending"), ("paid", "Paid"), ("failed", "Failed")]
    REFUND = [
        ("none", "No refund"), ("initiated", "Refund initiated"),
        ("refunded", "Refunded"), ("failed", "Refund failed - do manually"),
    ]

    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name="orders")
    status = models.CharField(max_length=20, choices=STATUS, default="placed")

    # address snapshot
    full_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15)
    address = models.TextField()
    pincode = models.CharField(max_length=10)

    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    coupon = models.ForeignKey(Coupon, null=True, blank=True, on_delete=models.SET_NULL)

    # razorpay
    razorpay_order_id = models.CharField(max_length=100, blank=True)
    razorpay_payment_id = models.CharField(max_length=100, blank=True)
    payment_status = models.CharField(max_length=10, choices=PAYMENT, default="pending")

    # manual tracking (admin fills)
    courier_name = models.CharField(max_length=100, blank=True)
    tracking_id = models.CharField(max_length=100, blank=True)

    # cancellation / refund
    cancel_reason = models.CharField(max_length=200, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    refund_status = models.CharField(max_length=10, choices=REFUND, default="none")
    refund_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    refund_id = models.CharField(max_length=100, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    name = models.CharField(max_length=200)           # snapshot
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()


class OrderTracking(models.Model):
    """Timeline entries admin adds manually."""
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="timeline")
    status = models.CharField(max_length=20, choices=Order.STATUS)
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class Review(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reviews")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="reviews")
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField()          # 1 to 5
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "product")
        ordering = ["-created_at"]