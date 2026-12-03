from django.urls import path
from . import views, agent_views

urlpatterns = [
    path("site-settings/", views.SiteSettingView.as_view()),
    path("banners/", views.BannerList.as_view()),
    path("contact/", views.ContactView.as_view()),
    path("testimonials/", views.TestimonialList.as_view()),
    path("blog/", views.BlogList.as_view()),
    path("blog/<slug:slug>/", views.BlogDetail.as_view()),
    path("agent/chat/", agent_views.AgentChatView.as_view()),
]
