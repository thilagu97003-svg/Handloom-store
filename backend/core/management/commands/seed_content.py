"""python manage.py seed_content  -> sample testimonials + blog posts (safe to re-run)."""
from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand

from core.models import BlogPost, Testimonial

TESTIMONIALS = [
    ("Meenakshi R.", "Madurai", 5, "The cotton saree feels exactly like the description. The fabric details on the product page helped me choose the right weight for summer."),
    ("Karthik S.", "Chennai", 5, "Ordered a veshti and angavastram for a family function. Good quality, and the order tracking updates were clear."),
    ("Divya Lakshmi", "Coimbatore", 4, "Lovely colours and a very easy checkout. The care instructions on every product are a nice touch."),
    ("Arun Kumar", "Virudhunagar", 5, "Smooth website and quick support. The coupon worked at checkout and the bedsheet is soft and breathable."),
]

POSTS = [
    ("warp-and-weft-how-a-saree-is-woven", "Warp and Weft: How a Saree Is Woven",
     "Every handloom fabric starts with two sets of threads. Here is how they come together on the loom.",
     """Every woven fabric is made from two sets of threads. The warp threads run along the length of the fabric and are stretched tight on the loom. The weft threads run across the width and are passed over and under the warp, one row at a time.

On a handloom, the weaver lifts different sets of warp threads using pedals and passes the weft through with a shuttle. The pattern you see in a saree border, from simple stripes to temple motifs, comes from how the warp threads are lifted before each pass.

The simplest interlacing is called plain weave, where the weft goes over one warp thread and under the next. Cotton sarees, shirts and veshtis are mostly plain weave. Twill and jacquard are other common weaves that create diagonal lines or detailed motifs.

Because each piece is woven by hand, small variations in the thread are normal. These slight irregularities are part of what makes a handloom fabric look and feel different from a machine-made one."""),
    ("how-to-care-for-your-silk-saree", "How to Care for Your Silk Saree",
     "Silk is a natural protein fibre and needs gentle handling. A few simple habits will keep your saree looking new for years.",
     """Silk is a protein fibre, so it reacts badly to harsh detergents, hot water and direct sunlight. For heavily woven or zari sarees, dry cleaning is the safest choice, at least for the first few washes.

After wearing, air the saree in the shade for a few hours before folding it. This lets moisture and perfume escape, which helps prevent stains and odours from settling into the fabric.

Store silk sarees folded in a soft muslin or cotton cloth rather than plastic. Plastic traps moisture. Refold the saree along different lines every few months, because creases that stay in one place for too long can weaken the threads.

Keep zari borders away from rough surfaces and avoid spraying perfume directly on the saree. Always check the care instructions on each product page before washing."""),
    ("cotton-or-linen-choosing-the-right-fabric", "Cotton or Linen: Choosing the Right Fabric",
     "Both are breathable and perfect for warm weather, but they feel and behave differently. Here is how to choose.",
     """Cotton comes from the fibres that grow around the seeds of the cotton plant. It is soft, absorbent and easy to care for, which is why it is the most common fabric in everyday handloom wear. Cotton also gets softer after every wash.

Linen is made from the flax plant. The fibres are stronger and stiffer than cotton, so linen feels crisp and has a natural slub texture. It dries quickly and stays cool, but it wrinkles easily.

GSM, or grams per square metre, tells you how heavy a fabric is. A light cotton saree may be around 100 GSM, while a terry towel can be 400 GSM or more. Higher GSM means a thicker, heavier fabric, and lower GSM means a lighter, flowy one.

For daily wear and humid weather, soft cotton is a safe choice. If you like a crisp, structured look and do not mind creases, linen is worth trying. A cotton-linen blend gives you a bit of both."""),
]


class Command(BaseCommand):
    help = "Load sample testimonials and blog posts"

    def handle(self, *args, **opts):
        if not Testimonial.objects.exists():
            for i, (n, loc, r, t) in enumerate(TESTIMONIALS, 1):
                Testimonial.objects.create(name=n, location=loc, rating=r, text=t, order=i)
        for i, (slug, title, excerpt, content) in enumerate(POSTS, 1):
            post, created = BlogPost.objects.get_or_create(
                slug=slug, defaults=dict(title=title, excerpt=excerpt, content=content))
            path = settings.BASE_DIR / "seed_images" / f"blog-{i}.jpg"
            if created and path.exists():
                with open(path, "rb") as f:
                    post.image.save(f"blog-{i}.jpg", File(f), save=True)
        self.stdout.write(self.style.SUCCESS(
            f"Done. {Testimonial.objects.count()} testimonials, {BlogPost.objects.count()} blog posts."))
