import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth, useCart, useToast } from '../context.jsx'
import { money } from '../utils.js'

export default function Cart() {
  const { user } = useAuth()
  const { cart, coupon, updateQty, remove, applyCoupon, removeCoupon } = useCart()
  const toast = useToast()
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const [coupons, setCoupons] = useState([])
  const [busy, setBusy] = useState(false)

  useEffect(() => { api.get('/coupons/').then((r) => setCoupons(r.data)).catch(() => {}) }, [])

  if (!user) return (
    <div className="container-x py-24 text-center">
      <i className="fa-solid fa-bag-shopping text-5xl text-gold" />
      <h1 className="section-title mt-5">Your cart is waiting</h1>
      <p className="mt-2 text-ink/60">Please login to view and manage your cart.</p>
      <Link to="/login" state={{ from: '/cart' }} className="btn btn-primary mt-6">Login / Register</Link>
    </div>
  )

  if (cart.items.length === 0) return (
    <div className="container-x py-24 text-center">
      <i className="fa-solid fa-bag-shopping text-5xl text-gold" />
      <h1 className="section-title mt-5">Your cart is empty</h1>
      <p className="mt-2 text-ink/60">Discover handloom pieces you will love.</p>
      <Link to="/shop" className="btn btn-primary mt-6">Start shopping</Link>
    </div>
  )

  const apply = async (c) => {
    const value = (c ?? code).trim()
    if (!value) return
    setBusy(true)
    const r = await applyCoupon(value)
    setBusy(false)
    if (r.error) toast(r.error, 'error')
    else { toast(`Coupon ${value.toUpperCase()} applied`); setCode('') }
  }
  const changeQty = async (id, q) => {
    const r = await updateQty(id, q)
    if (r.error) toast(r.error, 'error')
  }

  return (
    <div className="container-x py-10">
      <h1 className="section-title">Shopping cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {cart.items.map((i) => (
            <div key={i.id} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/5">
              <Link to={`/product/${i.slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-gold-light/50">
                {i.image && <img src={i.image} alt={i.name} className="h-full w-full object-cover" />}
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex justify-between gap-3">
                  <Link to={`/product/${i.slug}`} className="font-display text-lg font-semibold hover:text-brand">{i.name}</Link>
                  <button onClick={() => remove(i.id)} className="text-ink/40 hover:text-red-700" aria-label="Remove"><i className="fa-regular fa-trash-can" /></button>
                </div>
                <div className="flex items-end justify-between">
                  <div className="flex items-center rounded-full border border-ink/20">
                    <button onClick={() => changeQty(i.id, i.quantity - 1)} className="h-9 w-9" aria-label="Decrease"><i className="fa-solid fa-minus text-xs" /></button>
                    <span className="w-7 text-center text-sm font-semibold">{i.quantity}</span>
                    <button onClick={() => changeQty(i.id, i.quantity + 1)} className="h-9 w-9" aria-label="Increase"><i className="fa-solid fa-plus text-xs" /></button>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-ink/50">{money(i.price)} each</p>
                    <p className="text-lg font-semibold text-brand">{money(i.line_total)}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gold/20 lg:sticky lg:top-32">
          <h2 className="font-display text-xl font-semibold">Order summary</h2>

          <div className="mt-5">
            <label className="text-sm font-semibold">Have a coupon?</label>
            <div className="mt-2 flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter code" className="input !py-2.5 font-mono tracking-wider" />
              <button onClick={() => apply()} disabled={busy} className="btn btn-primary !px-5 !py-2.5">Apply</button>
            </div>
            {cart.coupon_code ? (
              <p className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <span><i className="fa-solid fa-circle-check mr-2" />{cart.coupon_code} applied</span>
                <button onClick={removeCoupon} className="text-xs underline">Remove</button>
              </p>
            ) : coupon && cart.coupon_message ? (
              <p className="mt-2 text-xs text-red-700">{cart.coupon_message}</p>
            ) : null}
            {coupons.length > 0 && !cart.coupon_code && (
              <div className="mt-3 flex flex-wrap gap-2">
                {coupons.map((c) => (
                  <button key={c.code} onClick={() => apply(c.code)} title={c.description}
                    className="rounded-full border border-dashed border-brand px-3 py-1 font-mono text-xs font-semibold text-brand hover:bg-brand hover:text-white">{c.code}</button>
                ))}
              </div>
            )}
          </div>

          <dl className="mt-6 space-y-3 border-t border-ink/10 pt-5 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
            {cart.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>− {money(cart.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{cart.shipping > 0 ? money(cart.shipping) : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-4 text-lg font-semibold"><dt>Total</dt><dd className="text-brand">{money(cart.total)}</dd></div>
          </dl>

          <button onClick={() => nav('/checkout')} className="btn btn-primary mt-6 w-full">Proceed to checkout <i className="fa-solid fa-arrow-right" /></button>
          <Link to="/shop" className="mt-3 block text-center text-sm text-ink/60 hover:text-brand">Continue shopping</Link>
        </aside>
      </div>
    </div>
  )
}
