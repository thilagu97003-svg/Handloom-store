from django.conf import settings
from django.contrib import admin, messages
from django.core.mail import send_mail
from django.db import transaction
from .models import Review

from .models import Coupon, Offer, Order, OrderItem, OrderTracking
from .cancel_views import issue_refund, process_cancellation, send_cancel_mail


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product", "name", "price", "quantity")
    can_delete = False


class OrderTrackingInline(admin.TabularInline):
    model = OrderTracking
    extra = 1


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "total", "payment_status", "status", "refund_status",
                    "courier_name", "tracking_id", "created_at")
    list_filter = ("status", "payment_status", "refund_status")
    list_editable = ("status",)
    search_fields = ("id", "user__email", "tracking_id", "full_name")
    readonly_fields = ("user", "subtotal", "discount", "total", "coupon",
                       "razorpay_order_id", "razorpay_payment_id", "payment_status",
                       "cancel_reason", "cancelled_at", "refund_status", "refund_amount", "refund_id")
    inlines = [OrderItemInline, OrderTrackingInline]
    actions = ["retry_refund", "mark_refunded"]

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        if not change or "status" not in form.changed_data:
            return

        # cancelled order-ah thirumba open panna koodaadhu (stock/refund already handled)
        if obj.cancelled_at and obj.status != "cancelled":
            obj.status = "cancelled"
            obj.save(update_fields=["status"])
            messages.error(request, f"Order #{obj.id} is already cancelled and cannot be reopened.")
            return

        # admin-la status = Cancelled -> same cancel + refund + stock flow
        if obj.status == "cancelled":
            if obj.cancelled_at is None:
                with transaction.atomic():
                    locked = Order.objects.select_for_update().get(pk=obj.pk)
                    note, message = process_cancellation(locked, "Cancelled by store")
                send_cancel_mail(locked, note)
                messages.info(request, f"Order #{obj.id}: {message}")
                if locked.refund_status == "failed":
                    messages.warning(request, f"Order #{obj.id}: refund failed. Use 'Retry refund' action or refund manually.")
            return

        # normal status change -> timeline entry + email the customer
        OrderTracking.objects.create(order=obj, status=obj.status,
                                     note=f"Status updated to {obj.get_status_display()}")
        body = f"Hi {obj.full_name},\n\nYour order #{obj.id} is now: {obj.get_status_display()}.\n"
        if obj.courier_name or obj.tracking_id:
            body += f"Courier: {obj.courier_name}\nTracking ID: {obj.tracking_id}\n"
        try:
            send_mail(f"Order #{obj.id} update", body, settings.DEFAULT_FROM_EMAIL, [obj.user.email])
        except Exception:
            pass

    @admin.action(description="Retry refund (only 'Refund failed' orders)")
    def retry_refund(self, request, queryset):
        ok = bad = 0
        for o in queryset.filter(status="cancelled", payment_status="paid", refund_status="failed"):
            try:
                o.refund_id, o.refund_status = issue_refund(o)
                o.save(update_fields=["refund_id", "refund_status"])
                OrderTracking.objects.create(
                    order=o, status="cancelled",
                    note=f"Refund of Rs.{o.refund_amount} initiated (Ref: {o.refund_id}). 5-7 working days.")
                ok += 1
            except Exception:
                bad += 1
        if ok:
            self.message_user(request, f"{ok} refund(s) retried successfully.", messages.SUCCESS)
        if bad:
            self.message_user(request, f"{bad} refund(s) failed again. Refund manually from the Razorpay dashboard.", messages.ERROR)
        if not ok and not bad:
            self.message_user(request, "No 'Refund failed' orders in your selection.", messages.WARNING)

    @admin.action(description="Mark refund as completed (refunded)")
    def mark_refunded(self, request, queryset):
        n = 0
        for o in queryset.filter(status="cancelled", refund_status__in=["initiated", "failed"]):
            o.refund_status = "refunded"
            o.save(update_fields=["refund_status"])
            OrderTracking.objects.create(
                order=o, status="cancelled",
                note=f"Refund of Rs.{o.refund_amount} completed.")
            n += 1
        self.message_user(request, f"{n} order(s) marked as refunded.", messages.SUCCESS)


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "value", "min_order", "valid_to", "used_count", "is_active")


@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
    list_display = ("title", "discount_percent", "category", "start_date", "end_date", "is_active")

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "stars", "short_comment", "user", "order", "created_at")
    list_filter = ("rating", "created_at")
    search_fields = ("product__name", "user__email", "comment")
    list_select_related = ("product", "user", "order")
    readonly_fields = ("user", "product", "order", "rating", "created_at")

    @admin.display(description="Rating", ordering="rating")
    def stars(self, obj):
        return "★" * obj.rating + "☆" * (5 - obj.rating)

    @admin.display(description="Review")
    def short_comment(self, obj):
        return obj.comment[:60] + ("…" if len(obj.comment) > 60 else "")

    def has_add_permission(self, request):
        return False   # reviews come only from verified, delivered orders