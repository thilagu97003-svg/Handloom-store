from django.urls import path
from . import views, checkout_views, mock_views, invoice_views, wishlist_views, review_views, cancel_views


urlpatterns = [
    path("offers/", views.OfferList.as_view()),
    path("coupons/", views.CouponList.as_view()),
    path("cart/", views.CartView.as_view()),
    path("cart/add/", views.CartAddView.as_view()),
    path("cart/items/<int:pk>/", views.CartItemView.as_view()),
    path("cart/apply-coupon/", views.ApplyCouponView.as_view()),
    path("orders/checkout/", checkout_views.CheckoutView.as_view()),
    path("orders/verify-payment/", checkout_views.VerifyPaymentView.as_view()),
    path("orders/mock-pay/", mock_views.MockPayView.as_view()),
    path("orders/", checkout_views.MyOrdersView.as_view()),
    path("orders/<int:pk>/", checkout_views.OrderDetailView.as_view()),
    path("orders/<int:pk>/cancel/", cancel_views.CancelOrderView.as_view()),
    path("orders/<int:pk>/invoice/", invoice_views.InvoiceView.as_view()),
    path("wishlist/", wishlist_views.WishlistView.as_view()),
    path("wishlist/toggle/", wishlist_views.WishlistToggleView.as_view()),
    path("reviews/", review_views.ReviewView.as_view()),
]