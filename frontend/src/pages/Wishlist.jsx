import { Link, useNavigate } from 'react-router-dom'
import { useAuth, useCart, useToast } from '../context.jsx'
import { useWishlist } from '../wishlist.jsx'
import { discountPct, money } from '../utils.js'

export default function Wishlist() {
  const { user } = useAuth()
  const { items, toggle } = useWishlist()
  const { add } = useCart()
  const toast = useToast()
  const nav = useNavigate()

  if (!user) return (
    <div className="container-x py-24 text-center">
      <i className="fa-regular fa-heart text-5xl text-gold" />
      <h1 className="section-title mt-5">Login to see your wishlist</h1>
      <Link to="/login" state={{ from: '/wishlist' }} className="btn btn-primary mt-6">Login / Register</Link>
    </div>
  )

  const addToCart = async (p, move) => {
    const r = await add(p.id, 1)
    if (r.error) { toast(r.error, 'error'); return }
    if (move) await toggle(p)          // move = add to cart + remove from wishlist
    else toast('Added to cart')
  }

  return (
    <div className="container-x py-10">
      <p className="eyebrow">Your account</p>
      <h1 className="section-title mt-2">My wishlist</h1>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-white p-14 text-center shadow-sm">
          <i className="fa-regular fa-heart text-4xl text-gold" />
          <p className="mt-4 font-semibold">Your wishlist is empty</p>
          <p className="mt-1 text-sm text-ink/60">Tap the heart on any product to save it here.</p>
          <Link to="/shop" className="btn btn-primary mt-5">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {items.map((p) => {
            const pct = discountPct(p)
            return (
              <div key={p.id} className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/5">
                <div className="relative aspect-[4/5] overflow-hidden bg-gold-light/50">
                  <Link to={`/product/${p.slug}`}>
                    {p.image && <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  </Link>
                  {pct > 0 && <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white">{pct}% OFF</span>}
                  <button onClick={() => toggle(p)} aria-label="Remove from wishlist"
                    className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-brand shadow">
                    <i className="fa-solid fa-heart" />
                  </button>
                </div>
                <div className="p-4">
                  <p className="text-xs uppercase tracking-widest text-gold">{p.category_name}</p>
                  <Link to={`/product/${p.slug}`} className="mt-1 block font-display text-lg font-semibold hover:text-brand">{p.name}</Link>
                  <p className="mt-1 font-semibold text-brand">
                    {money(p.final_price)} {pct > 0 && <span className="ml-1 text-sm font-normal text-ink/40 line-through">{money(p.price)}</span>}
                  </p>
                  {p.stock === 0 ? (
                    <p className="mt-3 text-sm font-medium text-red-700">Out of stock</p>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => addToCart(p, true)} className="btn btn-primary flex-1 !px-3 !py-2 text-sm">Move to cart</button>
                      <button onClick={() => nav(`/product/${p.slug}`)} className="btn btn-outline !px-3 !py-2 text-sm">View</button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}