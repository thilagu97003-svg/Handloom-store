import { useSite } from '../context.jsx'

export default function StoreMap() {
  const s = useSite()
  const address = (s.address || '').trim()
  if (!address) return null

  const q = encodeURIComponent(address)
  const embed = `https://www.google.com/maps?q=${q}&output=embed`
  const directions = `https://www.google.com/maps/search/?api=1&query=${q}`

  return (
    <aside className="h-fit overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/5">
      <iframe
        title={`${s.store_name || 'Store'} location on Google Maps`}
        src={embed}
        className="h-72 w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <div className="space-y-3 p-6 text-sm">
        <h2 className="font-display text-xl font-semibold">Visit us</h2>
        <p><i className="fa-solid fa-location-dot mr-2 text-gold" />{address}</p>
        {s.contact_phone && (
          <p><i className="fa-solid fa-phone mr-2 text-gold" />
            <a href={`tel:${s.contact_phone}`} className="hover:text-brand">{s.contact_phone}</a>
          </p>
        )}
        {s.contact_email && (
          <p><i className="fa-solid fa-envelope mr-2 text-gold" />
            <a href={`mailto:${s.contact_email}`} className="hover:text-brand">{s.contact_email}</a>
          </p>
        )}
        <a href={directions} target="_blank" rel="noreferrer" className="btn btn-primary mt-2 text-sm">
          <i className="fa-solid fa-diamond-turn-right mr-2" />Get directions
        </a>
      </div>
    </aside>
  )
}