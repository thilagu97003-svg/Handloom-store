import { Link, useNavigate } from 'react-router-dom'
import { useCart, useToast } from '../context.jsx'
import { discountPct, money } from '../utils.js'
import { useWishlist } from '../wishlist.jsx'

export default function ProductCard({ p }) {
  const { add } = useCart()
  const toast = useToast()
  const nav = useNavigate()
  const { has, toggle } = useWishlist()
  const liked = has(p.id)
  const pct = discountPct(p)

  const quickAdd = async (e) => {
    e.preventDefault()
    const r = await add(p.id, 1)
    if (r.needLogin) { toast('Please login to add items to your cart', 'info'); nav('/login', { state: { from: '/shop' } }) }
    else if (r.error) toast(r.error, 'error')
    else toast('Added to cart')
  }

  const wish = async (e) => {
    e.preventDefault(); e.stopPropagation()
    const r = await toggle(p)
    if (r.needLogin) { toast('Please login to use your wishlist', 'info'); nav('/login', { state: { from: '/wishlist' } }) }
  }

  return (
    <Link to={`/product/${p.slug}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/5 transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/5] overflow-hidden bg-gold-light/50">
        {p.image && (
          <img src={p.image} alt={p.name} loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        )}
        {pct > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white">{pct}% OFF</span>
        )}
        {p.stock === 0 && (
          <div className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-semibold text-ink">Out of stock</div>
        )}
        <button onClick={wish} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow transition hover:text-brand">
          <i className={`${liked ? 'fa-solid text-brand' : 'fa-regular'} fa-heart`} />
        </button>
        <button onClick={quickAdd} disabled={p.stock === 0} aria-label="Add to cart"
          className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-white text-brand shadow-lg transition hover:bg-brand hover:text-white disabled:hidden">
          <i className="fa-solid fa-cart-plus" />
        </button>
      </div>
      <div className="p-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">{p.category_name}</p>
        <h3 className="mt-1 line-clamp-1 font-display text-lg font-semibold">{p.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-ink/55">{[p.fabric, p.weave].filter(Boolean).join(' · ')}</p>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-semibold text-brand">{money(p.final_price)}</span>
          {pct > 0 && <span className="text-sm text-ink/40 line-through">{money(p.price)}</span>}
        </div>
      </div>
    </Link>
  )
}