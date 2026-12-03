import { Link } from 'react-router-dom'
import { useSite } from '../context.jsx'

export default function Footer() {
  const s = useSite()
  // Uses the links saved in admin Site settings; falls back to the platform home page if empty.
  const socials = [
    ['Instagram', s.instagram || 'https://www.instagram.com/', 'fa-brands fa-instagram'],
    ['Facebook', s.facebook || 'https://www.facebook.com/', 'fa-brands fa-facebook-f'],
    ['Twitter', s.twitter || 'https://x.com/', 'fa-brands fa-twitter'],
    ['WhatsApp', s.whatsapp ? `https://wa.me/${s.whatsapp}` : '', 'fa-brands fa-whatsapp'],
  ].filter((x) => x[1])

  return (
    <footer className="mt-16 bg-ink text-cream/80">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <h3 className="font-display text-2xl text-white">{s.store_name || 'Handloom Crafts'}</h3>
          <p className="mt-1 text-sm text-gold-light">{s.tagline}</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-cream/70">
            {(s.about_text || '').slice(0, 220)}{(s.about_text || '').length > 220 ? '…' : ''}
          </p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-3">
              {socials.map(([n, href, icon]) => (
                <a key={n} href={href} target="_blank" rel="noreferrer" aria-label={n}
                  className="grid h-10 w-10 place-items-center rounded-full border border-cream/30 transition hover:bg-gold hover:text-white">
                  <i className={icon} />
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h4 className="mb-4 font-semibold text-white">Quick links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shop" className="hover:text-gold-light">Shop all</Link></li>
            <li><Link to="/shop?category=sarees" className="hover:text-gold-light">Sarees</Link></li>
            <li><Link to="/about" className="hover:text-gold-light">About us</Link></li>
            <li><Link to="/blog" className="hover:text-gold-light">Blog</Link></li>
            <li><Link to="/orders" className="hover:text-gold-light">Track order</Link></li>
            <li><Link to="/wishlist" className="hover:text-gold-light">Wishlist</Link></li>
            <li><Link to="/refund-policy" className="hover:text-gold-light">Refund &amp; Cancellation</Link></li>
            <li><Link to="/contact" className="hover:text-gold-light">Contact us</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-semibold text-white">Contact</h4>
          <ul className="space-y-3 text-sm">
            {s.address && <li><i className="fa-solid fa-location-dot mr-2 text-gold" />{s.address}</li>}
            {s.contact_phone && <li><i className="fa-solid fa-phone mr-2 text-gold" />{s.contact_phone}</li>}
            {s.contact_email && <li><i className="fa-solid fa-envelope mr-2 text-gold" />{s.contact_email}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10 py-5 text-center text-xs text-cream/50">
        {s.footer_text || '© 2026 Handloom Crafts. All rights reserved.'}
      </div>
    </footer>
  )
}