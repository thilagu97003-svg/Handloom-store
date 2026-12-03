import { Link } from 'react-router-dom'
import { useSite } from '../context.jsx'

const Section = ({ title, children }) => (
  <section className="mt-8">
    <h2 className="font-display text-xl font-semibold text-brand">{title}</h2>
    <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink/80">{children}</div>
  </section>
)

export default function RefundPolicy() {
  const s = useSite()
  return (
    <div className="container-x max-w-3xl py-10">
      <p className="eyebrow">Policies</p>
      <h1 className="section-title mt-2">Refund &amp; Cancellation Policy</h1>
      <p className="mt-2 text-xs text-ink/50">Last updated: 3 December 2026</p>

      <Section title="1. Cancelling an order">
        <ul className="list-disc space-y-1 pl-5">
          <li>You can cancel an order yourself from <Link to="/orders" className="font-semibold text-brand underline">My Orders</Link> any time before it is shipped (while the status is <b>Order Placed</b> or <b>Packed</b>).</li>
          <li>Once an order is shipped, it can no longer be cancelled.</li>
          <li>If you cancel a paid order, you receive a full refund, including the shipping charge.</li>
        </ul>
      </Section>

      <Section title="2. Returns for damaged or wrong items">
        <ul className="list-disc space-y-1 pl-5">
          <li>If your item arrives damaged, defective or different from what you ordered, contact us within <b>7 days</b> of delivery.</li>
          <li>Please share clear photos (and an unboxing video if possible) along with your order number.</li>
          <li>After verification, we will offer a replacement or a refund.</li>
        </ul>
      </Section>

      <Section title="3. What is not covered">
        <ul className="list-disc space-y-1 pl-5">
          <li>Handloom fabrics are woven by hand, so small variations in weave, texture and colour are natural and are not defects.</li>
          <li>Slight colour differences caused by your screen settings.</li>
          <li>Items that have been worn, washed, altered or damaged after delivery.</li>
        </ul>
      </Section>

      <Section title="4. How and when you get your refund">
        <ul className="list-disc space-y-1 pl-5">
          <li>Refunds go back to the <b>original payment method</b> you used.</li>
          <li>After a refund is initiated, it usually reaches your account in <b>5-7 working days</b>, depending on your bank or card issuer.</li>
          <li>If a coupon was used, the refund is the amount you actually paid.</li>
          <li>If money was deducted but your order was not placed, the amount is normally reversed automatically within 5-7 working days. If not, please contact us.</li>
        </ul>
      </Section>

      <Section title="5. Need help?">
        <p>Write to us with your order number and we will get back to you as soon as possible.</p>
        <p>
          {s.contact_email && <span className="mr-4"><i className="fa-solid fa-envelope mr-2 text-gold" />{s.contact_email}</span>}
          {s.contact_phone && <span><i className="fa-solid fa-phone mr-2 text-gold" />{s.contact_phone}</span>}
        </p>
        <p><Link to="/contact" className="font-semibold text-brand underline">Contact us</Link></p>
      </Section>
    </div>
  )
}