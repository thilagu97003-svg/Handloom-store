"""Run:  python manage.py seed_store
Loads categories, 22 demo products with images, coupons, an offer and banners.
Safe to run again (it will not create duplicates)."""
from datetime import timedelta

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import Banner
from orders.models import Coupon, Offer
from store.models import Category, Product, ProductImage
from store.seed_data import BANNERS, CATEGORIES, PRODUCTS

IMG_DIR = settings.BASE_DIR / "seed_images"


def attach(field, filename):
    path = IMG_DIR / filename
    if not path.exists():
        return False
    with open(path, "rb") as f:
        field.save(filename, File(f), save=True)
    return True


class Command(BaseCommand):
    help = "Load demo products, coupons, offers and banners"

    def handle(self, *args, **opts):
        cats = {}
        for slug, name in CATEGORIES:
            cats[slug], _ = Category.objects.get_or_create(slug=slug, defaults={"name": name})

        made = 0
        for p in PRODUCTS:
            prod, created = Product.objects.update_or_create(
                slug=p["slug"],
                defaults=dict(
                    category=cats[p["category"]], name=p["name"], description=p["description"],
                    price=p["price"], discount_price=p["discount_price"], stock=p["stock"],
                    fabric=p["fabric"], weave=p["weave"], gsm=p["gsm"], color=p["color"],
                    care_instructions=p["care"], is_featured=p["featured"], is_active=True),
            )
            made += int(created)
            if not prod.images.exists():
                for n in (1, 2):
                    img = ProductImage(product=prod, is_primary=(n == 1))
                    img.image.name = ""
                    with open(IMG_DIR / f"{p['slug']}-{n}.jpg", "rb") as f:
                        img.image.save(f"{p['slug']}-{n}.jpg", File(f), save=False)
                    img.save()

        for slug, _ in CATEGORIES:
            c = cats[slug]
            if not c.image:
                first = Product.objects.filter(category=c).first()
                if first:
                    attach(c.image, f"{first.slug}-1.jpg")

        now = timezone.now()
        Coupon.objects.get_or_create(code="WELCOME10", defaults=dict(
            description="10% off on orders above Rs.500 (max Rs.200)", discount_type="percent",
            value=10, min_order=500, max_discount=200, valid_from=now,
            valid_to=now + timedelta(days=90), usage_limit=500))
        Coupon.objects.get_or_create(code="SAVE200", defaults=dict(
            description="Flat Rs.200 off on orders above Rs.1999", discount_type="flat",
            value=200, min_order=1999, valid_from=now,
            valid_to=now + timedelta(days=90), usage_limit=200))

        today = timezone.localdate()
        Offer.objects.get_or_create(title="Festive Handloom Sale", defaults=dict(
            description="Flat 15% off on all sarees this month.", discount_percent=15,
            category=cats["sarees"], start_date=today, end_date=today + timedelta(days=30)))

        if not Banner.objects.exists():
            for i, b in enumerate(BANNERS, 1):
                banner = Banner(title=b["title"], subtitle=b["subtitle"], link=b["link"], order=i)
                with open(IMG_DIR / f"banner-{i}.jpg", "rb") as f:
                    banner.image.save(f"banner-{i}.jpg", File(f), save=False)
                banner.save()

        self.stdout.write(self.style.SUCCESS(
            f"Done. {made} new products, {Product.objects.count()} total."))