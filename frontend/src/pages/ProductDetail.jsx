import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../api'
import { useCart, useSite, useToast } from '../context.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { discountPct, money } from '../utils.js'
import { useWishlist } from '../wishlist.jsx'

function Stars({ value = 0 }) {
  return (
    <span className="text-gold" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <i key={n} className={`${n <= Math.round(value) ? 'fa-solid' : 'fa-regular'} fa-star`} />)}
    </span>
  )
}

export default function ProductDetail() {
  const { slug } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const site = useSite()
  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const [p, setP] = useState(null)
  const [missing, setMissing] = useState(false)
  const [active, setActive] = useState(0)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState('desc')
  const [related, setRelated] = useState([])
  const [rv, setRv] = useState(null)

  useEffect(() => {
    setP(null); setMissing(false); setActive(0); setQty(1); setTab('desc'); setRv(null)
    api.get(`/products/${slug}/`).then((r) => {
      setP(r.data)
      api.get('/reviews/', { params: { product_id: r.data.id } }).then((x) => setRv(x.data)).catch(() => {})
      api.get('/products/', { params: { category: r.data.category_slug } })
        .then((x) => setRelated(x.data.filter((i) => i.slug !== slug).slice(0, 4))).catch(() => {})
    }).catch(() => setMissing(true))
  }, [slug])

  if (missing) return (
    <div className="container-x py-24 text-center">
      <h1 className="section-title">Product not found</h1>
      <Link to="/shop" className="btn btn-primary mt-6">Back to shop</Link>
    </div>
  )
  if (!p) return <div className="container-x py-24 text-center text-ink/50">Loading…</div>

  const images = [...(p.images || [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
  const gallery = images.length ? images.map((i) => i.image) : p.image ? [p.image] : []
  const pct = discountPct(p)

  const addToCart = async (goCart) => {
    const r = await add(p.id, qty)
    if (r.needLogin) { toast('Please login to add items to your cart', 'info'); nav('/login', { state: { from: `/product/${slug}` } }); return }
    if (r.error) { toast(r.error, 'error'); return }
    if (goCart) nav('/cart'); else toast('Added to cart')
  }

  const wish = async () => {
    const r = await toggle(p)
    if (r.needLogin) { toast('Please login to use your wishlist', 'info'); nav('/login', { state: { from: `/product/${slug}` } }) }
  }

  const rows = [
    ['Fabric', p.fabric], ['Weave', p.weave], ['GSM', p.gsm ? `${p.gsm} g/m²` : ''], ['Colour', p.color],
  ].filter((r) => r[1])

  return (
    <div className="container-x py-10">
      <nav className="mb-6 text-sm text-ink/50">
        <Link to="/" className="hover:text-brand">Home</Link> / <Link to="/shop" className="hover:text-brand">Shop</Link> /{' '}
        <Link to={`/shop?category=${p.category_slug}`} className="hover:text-brand">{p.category_name}</Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-gold-light/50 shadow-sm">
            {gallery[active] && <img src={gallery[active]} alt={p.name} className="h-full w-full object-cover" />}
          </div>
          {gallery.length > 1 && (
            <div className="mt-4 flex gap-3">
              {gallery.map((g, i) => (
                <button key={g} onClick={() => setActive(i)}
                  className={`h-20 w-16 overflow-hidden rounded-lg ring-2 transition ${i === active ? 'ring-brand' : 'ring-transparent opacity-70 hover:opacity-100'}`}>
                  <img src={g} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="eyebrow">{p.category_name}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{p.name}</h1>
          {rv && rv.count > 0 && (
            <p className="mt-2 flex items-center gap-2 text-sm">
              <Stars value={rv.average} />
              <span className="text-ink/60">{rv.average} ({rv.count} review{rv.count > 1 ? 's' : ''})</span>
            </p>
          )}
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-semibold text-brand">{money(p.final_price)}</span>
            {pct > 0 && <>
              <span className="text-lg text-ink/40 line-through">{money(p.price)}</span>
              <span className="rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white">{pct}% OFF</span>
            </>}
          </div>
          <p className="mt-1 text-xs text-ink/50">Inclusive of all taxes</p>

          <p className={`mt-5 text-sm font-medium ${p.stock === 0 ? 'text-red-700' : p.stock <= 5 ? 'text-amber-700' : 'text-emerald-700'}`}>
            <i className="fa-solid fa-circle mr-2 text-[8px]" />
            {p.stock === 0 ? 'Out of stock' : p.stock <= 5 ? `Only ${p.stock} left` : 'In stock'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full border border-ink/20 bg-white">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="h-11 w-11" aria-label="Decrease"><i className="fa-solid fa-minus text-xs" /></button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button onClick={() => setQty(Math.min(p.stock || 1, qty + 1))} className="h-11 w-11" aria-label="Increase"><i className="fa-solid fa-plus text-xs" /></button>
            </div>
            <button disabled={p.stock === 0} onClick={() => addToCart(false)} className="btn btn-outline flex-1 sm:flex-none"><i className="fa-solid fa-cart-plus" /> Add to cart</button>
            <button disabled={p.stock === 0} onClick={() => addToCart(true)} className="btn btn-primary flex-1 sm:flex-none">Buy now</button>
            <button onClick={wish} aria-label="Wishlist" className="grid h-11 w-11 place-items-center rounded-full border border-ink/20 bg-white text-lg hover:border-brand">
              <i className={`${has(p.id) ? 'fa-solid text-brand' : 'fa-regular'} fa-heart`} />
            </button>
          </div>

          {rows.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-3 rounded-2xl bg-white p-5 ring-1 ring-gold/20">
              {rows.map(([k, v]) => (
                <div key={k}><p className="text-xs uppercase tracking-widest text-gold">{k}</p><p className="mt-0.5 font-medium">{v}</p></div>
              ))}
            </div>
          )}

          <div className="mt-8">
            <div className="flex gap-6 border-b border-ink/10">
              {[['desc', 'Description'], ['fabric', 'Fabric details'], ['care', 'Care & delivery']].map(([k, l]) => (
                <button key={k} onClick={() => setTab(k)}
                  className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${tab === k ? 'border-brand text-brand' : 'border-transparent text-ink/50 hover:text-ink'}`}>{l}</button>
              ))}
            </div>
            <div className="py-5 text-sm leading-relaxed text-ink/75">
              {tab === 'desc' && <p>{p.description}</p>}
              {tab === 'fabric' && (
                <table className="w-full text-left">
                  <tbody>
                    {rows.map(([k, v]) => (
                      <tr key={k} className="border-b border-ink/10"><th className="w-1/3 py-2.5 font-semibold">{k}</th><td>{v}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              {tab === 'care' && (
                <div className="space-y-3">
                  <p><i className="fa-solid fa-hand-holding-droplet mr-2 text-gold" />{p.care_instructions || 'Follow the care label.'}</p>
                  <p><i className="fa-solid fa-truck mr-2 text-gold" />
                    {site.free_shipping_above ? `Free delivery above ${money(site.free_shipping_above)}. ` : ''}
                    {Number(site.shipping_charge) > 0 ? `Otherwise ${money(site.shipping_charge)} shipping.` : ''}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="section-title">Customer reviews</h2>
        {!rv || rv.count === 0 ? (
          <p className="mt-4 text-sm text-ink/55">No reviews yet. Buy this product and review it once it is delivered.</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {rv.reviews.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/5">
                <div className="flex items-center justify-between">
                  <Stars value={r.rating} />
                  <span className="text-xs text-ink/40">{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                {r.comment && <p className="mt-3 text-sm leading-relaxed text-ink/75">{r.comment}</p>}
                <p className="mt-3 text-xs font-semibold text-ink/60">{r.name}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="section-title">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((r) => <ProductCard key={r.id} p={r} />)}
          </div>
        </section>
      )}
    </div>
  )
}