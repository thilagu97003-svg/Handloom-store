import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api'
import { useAuth, useToast } from '../context.jsx'
import { money } from '../utils.js'

const STEPS = [
  ['placed', 'Placed', 'fa-receipt'], ['packed', 'Packed', 'fa-box'], ['shipped', 'Shipped', 'fa-truck'],
  ['out_for_delivery', 'Out for delivery', 'fa-motorcycle'], ['delivered', 'Delivered', 'fa-circle-check'],
]
const CANCEL_REASONS = [
  'Ordered by mistake',
  'Found a better price elsewhere',
  'Delivery is taking too long',
  'Want to change size / colour / address',
  'Other',
]
const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function ItemReview({ orderId, item, reviewed, onDone }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  if (reviewed) return <p className="mt-1 text-xs text-emerald-700"><i className="fa-solid fa-circle-check mr-1" />Thanks for your review</p>
  if (!open) return (
    <button onClick={() => setOpen(true)} className="mt-1 text-xs font-semibold text-brand underline">
      <i className="fa-regular fa-star mr-1" />Rate &amp; review
    </button>
  )

  const submit = async () => {
    if (!rating) { setErr('Please select a star rating'); return }
    if (text.trim().length > 1000) { setErr('Review can be at most 1000 characters'); return }
    setErr(''); setBusy(true)
    try {
      await api.post('/reviews/', { order_id: orderId, product_id: item.product_id, rating, comment: text.trim() })
      toast('Thank you for your review! We have sent you a confirmation email.')
      onDone(item.product_id)
    } catch (e) { setErr(errorMessage(e)) } finally { setBusy(false) }
  }

  return (
    <div className="mt-3 rounded-xl bg-cream p-4">
      <p className="text-sm font-semibold">How was {item.name}?</p>
      <div className="mt-2 flex gap-1 text-2xl text-gold">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} star`} onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}>
            <i className={`${n <= (hover || rating) ? 'fa-solid' : 'fa-regular'} fa-star`} />
          </button>
        ))}
      </div>
      <textarea rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Share your experience (optional)" className="input mt-3 resize-none" />
      <p className="mt-1 text-right text-xs text-ink/40">{text.length}/1000</p>
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button onClick={submit} disabled={busy} className="btn btn-primary !px-4 !py-2 text-sm">{busy ? 'Submitting…' : 'Submit review'}</button>
        <button onClick={() => setOpen(false)} className="btn btn-outline !px-4 !py-2 text-sm">Cancel</button>
      </div>
    </div>
  )
}

function CancelOrder({ order, onDone }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  if (!open) return (
    <button onClick={() => setOpen(true)} className="btn btn-outline text-sm">
      <i className="fa-solid fa-ban mr-2" />Cancel order
    </button>
  )

  const submit = async () => {
    const final = reason === 'Other' ? other.trim() : reason
    if (!final || final.length < 3) { setErr('Please tell us why you are cancelling'); return }
    setErr(''); setBusy(true)
    try {
      const r = await api.post(`/orders/${order.id}/cancel/`, { reason: final })
      toast(r.data.message || 'Order cancelled')
      onDone()
    } catch (e) { setErr(errorMessage(e)) } finally { setBusy(false) }
  }

  return (
    <div className="rounded-xl bg-cream p-4">
      <p className="text-sm font-semibold">Why do you want to cancel order #{order.id}?</p>
      <div className="mt-3 space-y-2 text-sm">
        {CANCEL_REASONS.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2">
            <input type="radio" name={`cancel-${order.id}`} checked={reason === r} onChange={() => setReason(r)} />
            {r}
          </label>
        ))}
      </div>
      {reason === 'Other' && (
        <textarea rows={2} maxLength={200} value={other} onChange={(e) => setOther(e.target.value)}
          placeholder="Tell us more" className="input mt-3 resize-none" />
      )}
      <p className="mt-3 text-xs text-ink/60">
        If you have paid, the amount is refunded to your original payment method in 5-7 working days.{' '}
        <Link to="/refund-policy" className="font-semibold text-brand underline">Read refund policy</Link>
      </p>
      {err && <p className="mt-2 text-xs text-red-700">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button onClick={submit} disabled={busy} className="btn btn-primary !px-4 !py-2 text-sm">{busy ? 'Cancelling…' : 'Confirm cancellation'}</button>
        <button onClick={() => setOpen(false)} disabled={busy} className="btn btn-outline !px-4 !py-2 text-sm">Keep order</button>
      </div>
    </div>
  )
}

function OrderCard({ o, startOpen, reload }) {
  const [open, setOpen] = useState(startOpen)
  const [done, setDone] = useState({})
  const [dl, setDl] = useState(false)
  const downloadInvoice = async () => {
    setDl(true)
    try {
      const r = await api.get(`/orders/${o.id}/invoice/`, { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `invoice-${o.id}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Invoice download failed. Please try again.')
    } finally {
      setDl(false)
    }
  }
  const cancelled = o.status === 'cancelled'
  const canCancel = o.status === 'placed' || o.status === 'packed'
  const cur = STEPS.findIndex((s) => s[0] === o.status)
  const badge = cancelled ? 'bg-red-100 text-red-700' : o.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-gold-light text-brand'

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/5">
      <button onClick={() => setOpen(!open)} className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left">
        <div>
          <p className="font-display text-lg font-semibold">Order #{o.id}</p>
          <p className="text-xs text-ink/50">{when(o.created_at)} · {o.items.length} item{o.items.length > 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge}`}>{o.status_label}</span>
          <span className="font-semibold text-brand">{money(o.total)}</span>
          <i className={`fa-solid fa-chevron-${open ? 'up' : 'down'} text-ink/40`} />
        </div>
      </button>

      {open && (
        <div className="border-t border-ink/10 px-5 py-6">
          {cancelled ? (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              <i className="fa-solid fa-ban mr-2" />This order was cancelled. Refund details (if any) are in the tracking updates below.
            </p>
          ) : (
            <div className="overflow-x-auto pb-2">
              <ol className="flex min-w-[520px] items-start">
                {STEPS.map(([k, label, icon], i) => {
                  const reached = i <= cur
                  return (
                    <li key={k} className="relative flex flex-1 flex-col items-center text-center">
                      {i > 0 && <span className={`absolute right-1/2 top-5 h-1 w-full ${i <= cur ? 'bg-brand' : 'bg-ink/10'}`} />}
                      <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full text-sm ${reached ? 'bg-brand text-white' : 'bg-ink/10 text-ink/40'}`}><i className={`fa-solid ${icon}`} /></span>
                      <span className={`mt-2 text-xs font-semibold ${reached ? 'text-brand' : 'text-ink/40'}`}>{label}</span>
                    </li>
                  )
                })}
              </ol>
            </div>
          )}

          {(o.courier_name || o.tracking_id) && (
            <div className="mt-5 grid gap-3 rounded-xl bg-cream p-4 text-sm sm:grid-cols-2">
              <p><span className="text-xs uppercase tracking-widest text-gold">Courier</span><br /><b>{o.courier_name || '—'}</b></p>
              <p><span className="text-xs uppercase tracking-widest text-gold">Tracking ID</span><br /><b className="font-mono">{o.tracking_id || '—'}</b></p>
            </div>
          )}

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="font-semibold">Tracking updates</h3>
              <ul className="mt-3 space-y-4 border-l-2 border-gold/30 pl-5">
                {[...o.timeline].reverse().map((t, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand ring-4 ring-white" />
                    <p className="text-sm font-semibold">{t.label}</p>
                    {t.note && <p className="text-xs text-ink/60">{t.note}</p>}
                    <p className="text-xs text-ink/40">{when(t.created_at)}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold">Items</h3>
              <ul className="mt-3 divide-y divide-ink/10 text-sm">
                {o.items.map((i, k) => (
                  <li key={k} className="py-2">
                    <div className="flex justify-between"><span>{i.name} <span className="text-ink/50">× {i.quantity}</span></span><span>{money(i.line_total)}</span></div>
                    {o.status === 'delivered' && (
                      <ItemReview orderId={o.id} item={i} reviewed={i.reviewed || !!done[i.product_id]}
                        onDone={(pid) => setDone((d) => ({ ...d, [pid]: true }))} />
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-ink/60"><i className="fa-solid fa-location-dot mr-1 text-gold" />{o.full_name}, {o.address} - {o.pincode}</p>
              {!cancelled && (
                <button onClick={downloadInvoice} disabled={dl} className="btn btn-primary mt-4 text-sm">
                  <i className="fa-solid fa-file-arrow-down mr-2" />{dl ? 'Preparing…' : 'Download Invoice'}
                </button>
              )}
              {canCancel && <div className="mt-3"><CancelOrder order={o} onDone={reload} /></div>}
              {!cancelled && !canCancel && o.status !== 'delivered' && (
                <p className="mt-3 text-xs text-ink/50">
                  Shipped orders cannot be cancelled. See our{' '}
                  <Link to="/refund-policy" className="font-semibold text-brand underline">refund policy</Link>.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState(null)
  const load = () => api.get('/orders/').then((r) => setOrders(r.data)).catch(() => setOrders([]))
  useEffect(() => { if (user) load() }, [user])

  if (!user) return (
    <div className="container-x py-24 text-center">
      <h1 className="section-title">Login to see your orders</h1>
      <Link to="/login" state={{ from: '/orders' }} className="btn btn-primary mt-6">Login / Register</Link>
    </div>
  )
  return (
    <div className="container-x max-w-4xl py-10">
      <p className="eyebrow">Your account</p>
      <h1 className="section-title mt-2">My orders</h1>
      {orders === null ? <p className="mt-8 text-ink/50">Loading…</p> : orders.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-white p-14 text-center shadow-sm">
          <i className="fa-solid fa-box-open text-4xl text-gold" />
          <p className="mt-4 font-semibold">No orders yet</p>
          <Link to="/shop" className="btn btn-primary mt-5">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">{orders.map((o, i) => <OrderCard key={o.id} o={o} startOpen={i === 0} reload={load} />)}</div>
      )}
    </div>
  )
}