export default function Logo({ className = 'h-11 w-11' }) {
  const cream = '#fdf6e9'
  const gold = '#e8b84a'
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* badge */}
      <rect x="1" y="1" width="46" height="46" rx="12" fill="currentColor" />

      {/* loom beams */}
      <rect x="8" y="9" width="32" height="3.5" rx="1.75" fill={cream} />
      <rect x="8" y="35.5" width="32" height="3.5" rx="1.75" fill={cream} />

      {/* warp threads */}
      {[13, 18.5, 24, 29.5, 35].map((x) => (
        <line key={x} x1={x} y1="12.5" x2={x} y2="35.5" stroke={cream} strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
      ))}

      {/* woven cloth (gold weave) */}
      {[11, 16.5, 22, 27.5, 33].map((x) => (
        <rect key={`a${x}`} x={x} y="26.5" width="3.8" height="2.2" rx="1.1" fill={gold} />
      ))}
      {[13.75, 19.25, 24.75, 30.25].map((x) => (
        <rect key={`b${x}`} x={x} y="29.8" width="3.8" height="2.2" rx="1.1" fill={gold} />
      ))}
      {[11, 16.5, 22, 27.5, 33].map((x) => (
        <rect key={`c${x}`} x={x} y="33.1" width="3.8" height="2.2" rx="1.1" fill={gold} />
      ))}

      {/* shuttle */}
      <path d="M12 18.6 H32 L36.5 20.9 L32 23.2 H12 L7.5 20.9 Z" fill={gold} />
      <line x1="13" y1="20.9" x2="31" y2="20.9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}