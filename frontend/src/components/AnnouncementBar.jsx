export default function AnnouncementBar({ text = '' }) {
  const offers = text
    .split('|')
    .map((t) => t.trim())
    .filter(Boolean)

  if (offers.length === 0) return null

  // seamless loop-ku offers-ah repeat panrom
  const items = [...offers, ...offers, ...offers, ...offers]

  return (
    <div className="overflow-hidden bg-brand text-xs font-medium tracking-wide text-white">
      <div className="marquee-track flex w-max py-2">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
            {items.map((offer, i) => (
              <span key={i} className="flex items-center whitespace-nowrap">
                <span className="px-8">{offer}</span>
                <span className="text-gold-light">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}