from io import BytesIO
from xml.sax.saxutils import escape

from django.http import HttpResponse
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Order

SHOP_NAME = "Handloom Crafts"
SHOP_TAGLINE = "Handcrafted sarees & handloom textiles"
BRAND = colors.HexColor("#7a0c20")  # maroon, change to match your theme


def rs(x):
    return f"Rs. {x:,.2f}"


def build_invoice(order):
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
        topMargin=16 * mm, bottomMargin=16 * mm,
        title=f"Invoice INV-{order.id:05d}")
    ss = getSampleStyleSheet()
    normal = ParagraphStyle("n", parent=ss["Normal"], fontSize=10, leading=14)
    small = ParagraphStyle("s", parent=normal, fontSize=9, textColor=colors.grey)
    h_shop = ParagraphStyle("h", parent=ss["Title"], fontSize=22, textColor=BRAND, alignment=0, spaceAfter=2)
    h_inv = ParagraphStyle("i", parent=normal, fontSize=16, alignment=2, textColor=BRAND)
    right = ParagraphStyle("r", parent=normal, alignment=2)

    story = []

    head = Table(
        [[Paragraph(escape(SHOP_NAME), h_shop), Paragraph("<b>INVOICE</b>", h_inv)],
         [Paragraph(escape(SHOP_TAGLINE), small),
          Paragraph(f"No: <b>INV-{order.id:05d}</b><br/>Date: {timezone.localtime(order.created_at):%d %b %Y}", right)]],
        colWidths=[100 * mm, 74 * mm])
    head.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP")]))
    story += [head, Spacer(1, 6 * mm)]

    story.append(Paragraph("<b>Billed to</b>", normal))
    story.append(Paragraph(
        f"{escape(order.full_name)}<br/>{escape(order.address)} - {escape(order.pincode)}<br/>Phone: {escape(order.phone)}",
        normal))
    story.append(Spacer(1, 6 * mm))

    rows = [["#", "Item", "Qty", "Price", "Amount"]]
    for n, it in enumerate(order.items.all(), 1):
        rows.append([str(n), Paragraph(escape(it.name), normal), str(it.quantity),
                     rs(it.price), rs(it.price * it.quantity)])
    t = Table(rows, colWidths=[10 * mm, 82 * mm, 14 * mm, 32 * mm, 36 * mm], repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BRAND),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 1), (-1, -1), 0.25, colors.lightgrey),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story += [t, Spacer(1, 5 * mm)]

    tot = [["Subtotal", rs(order.subtotal)]]
    if order.discount and order.discount > 0:
        label = f"Discount ({order.coupon.code})" if order.coupon else "Discount"
        tot.append([label, "- " + rs(order.discount)])
    tot.append(["Total paid", rs(order.total)])
    tt = Table(tot, colWidths=[40 * mm, 36 * mm], hAlign="RIGHT")
    tt.setStyle(TableStyle([
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("LINEABOVE", (0, -1), (-1, -1), 0.75, BRAND),
        ("TEXTCOLOR", (0, -1), (-1, -1), BRAND),
    ]))
    story += [tt, Spacer(1, 8 * mm)]

    pay = f"Payment status: <b>{order.get_payment_status_display()}</b>"
    if order.razorpay_payment_id:
        pay += f"<br/>Payment ID: {escape(order.razorpay_payment_id)}"
    pay += f"<br/>Order status: {order.get_status_display()}"
    if order.courier_name or order.tracking_id:
        pay += f"<br/>Courier: {escape(order.courier_name or '-')} | Tracking ID: {escape(order.tracking_id or '-')}"
    story += [Paragraph(pay, normal), Spacer(1, 12 * mm),
              Paragraph("Thank you for shopping with us! This is a computer-generated invoice and needs no signature.", small)]

    doc.build(story)
    return buf.getvalue()


class InvoiceView(APIView):
    """GET /api/orders/<id>/invoice/ -> PDF (only the logged-in user's own paid order)."""
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        order = (Order.objects.filter(pk=pk, user=request.user, payment_status="paid")
                 .select_related("coupon").prefetch_related("items").first())
        if not order:
            return Response({"error": "Order not found"}, status=404)
        resp = HttpResponse(build_invoice(order), content_type="application/pdf")
        resp["Content-Disposition"] = f'attachment; filename="invoice-{order.id}.pdf"'
        return resp