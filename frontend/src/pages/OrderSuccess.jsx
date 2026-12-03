import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context.jsx'
import { money } from '../utils.js'

export default function OrderSuccess() {
  const { id } = useParams()
  const { user } = useAuth()
  const [o, setO] = useState(null)
  const [missing, setMissing] = useState(false)
  useEffect(() => { api.get(`/orders/${id}/`).then((r) => setO(r.data)).catch(() => setMissing(true)) }, [id])

  if (missing) return <div className="container-x py-24 text-center"><h1 className="section-title">Order not found</h1><Link to="/orders" className="btn btn-primary mt-6">My orders</Link></div>
  if (!o) return <div className="container-x py-24 text-center text-ink/50">Loading…</div>

  return (
    <div className="container-x max-w-2xl py-14">
      <div className="text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-3xl text-emerald-700"><i className="fa-solid fa-check" /></span>
        <h1 className="mt-6 font-display text-4xl font-semibold">Thank you for your order!</h1>
        <p className="mt-2 text-ink/60">Order <b>#{o.id}</b> is confirmed{user?.email ? <>. A confirmation email is on its way to <b>{user.email}</b>.</> : '.'}</p>
      </div>

      <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gold/20">
        <ul className="divide-y divide-ink/10">
          {o.items.map((i, k) => (
            <li key={k} className="flex justify-between py-3 text-sm"><span>{i.name} <span className="text-ink/50">× {i.quantity}</span></span><span className="font-semibold">{money(i.line_total)}</span></li>
          ))}
        </ul>
        <dl className="mt-3 space-y-2 border-t border-ink/10 pt-4 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount ({o.coupon})</dt><dd>− {money(o.discount)}</dd></div>}
          <div className="flex justify-between text-lg font-semibold"><dt>Paid</dt><dd className="text-brand">{money(o.total)}</dd></div>
        </dl>
        <div className="mt-5 rounded-xl bg-cream p-4 text-sm">
          <p className="font-semibold">Delivering to</p>
          <p className="mt-1 text-ink/70">{o.full_name} · {o.phone}<br />{o.address} - {o.pincode}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/orders" className="btn btn-primary"><i className="fa-solid fa-truck-fast" /> Track my order</Link>
        <Link to="/shop" className="btn btn-outline">Continue shopping</Link>
      </div>
    </div>
  )
}
