import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../api'
import { useAuth, useCart, useSite, useToast } from '../context.jsx'
import PayModal from '../components/PayModal.jsx'
import { money } from '../utils.js'

const STATES = ['Tamil Nadu', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Maharashtra', 'Delhi', 'Gujarat', 'West Bengal', 'Other']

const STATE_PIN = {   // first 2 digits of the pincode for each state
  'Tamil Nadu': [60, 64], 'Kerala': [67, 69], 'Karnataka': [56, 59], 'Andhra Pradesh': [51, 53],
  'Telangana': [50, 50], 'Maharashtra': [40, 44], 'Delhi': [11, 11], 'Gujarat': [36, 39], 'West Bengal': [70, 74],
}
const NAME_RE = /^\p{L}[\p{L}\s.'-]{1,59}$/u
const PLACE_RE = /^[\p{L}][\p{L}\s.'-]{1,49}$/u

// "+91 98765 43210" / "098765-43210" -> "9876543210"
const cleanPhone = (v) => {
  let d = String(v).replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2)
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  return d
}

function validate(a) {
  const e = {}
  const name = a.full_name.trim()
  if (!name) e.full_name = 'Please enter your full name'
  else if (!NAME_RE.test(name)) e.full_name = 'Name can contain only letters (2 to 60 characters)'

  if (!a.phone.trim()) e.phone = 'Please enter your phone number'
  else if (!/^[6-9]\d{9}$/.test(cleanPhone(a.phone))) e.phone = 'Enter a valid 10-digit mobile number'

  const l1 = a.line1.trim()
  if (!l1) e.line1 = 'Please enter your house no and street'
  else if (l1.length < 5) e.line1 = 'Address is too short (at least 5 characters)'
  else if (l1.length > 100) e.line1 = 'Address can be at most 100 characters'
  if (a.line2.trim().length > 100) e.line2 = 'Address can be at most 100 characters'

  const city = a.city.trim()
  if (!city) e.city = 'Please enter your city'
  else if (!PLACE_RE.test(city)) e.city = 'Enter a valid city name (letters only)'

  if (!a.state) e.state = 'Please select your state'

  const pin = a.pincode.trim()
  if (!pin) e.pincode = 'Please enter your pincode'
  else if (!/^[1-9]\d{5}$/.test(pin)) e.pincode = 'Enter a valid 6-digit pincode'
  else if (STATE_PIN[a.state]) {
    const p = Number(pin.slice(0, 2)), [lo, hi] = STATE_PIN[a.state]
    if (p < lo || p > hi) e.pincode = `This pincode does not belong to ${a.state}`
  }
  return e
}

const loadRazorpay = () => new Promise((resolve) => {
  if (window.Razorpay) return resolve(true)
  const s = document.createElement('script')
  s.src = 'https://checkout.razorpay.com/v1/checkout.js'
  s.onload = () => resolve(true)
  s.onerror = () => resolve(false)
  document.body.appendChild(s)
})

export default function Checkout() {
  const { user } = useAuth()
  const { cart, reload } = useCart()
  const site = useSite()
  const toast = useToast()
  const nav = useNavigate()
  const [a, setA] = useState({ full_name: user?.name || '', phone: user?.phone || '', line1: '', line2: '', city: '', state: 'Tamil Nadu', pincode: '' })
  const [busy, setBusy] = useState(false)
  const [session, setSession] = useState(null)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState({})
  const set = (k) => (e) => {
    const value = e.target.value
    setA((prev) => ({ ...prev, [k]: value }))
    setErr((prev) => (prev[k] || (k === 'state' && prev.pincode) ? { ...prev, [k]: '', ...(k === 'state' ? { pincode: '' } : {}) } : prev))
  }
  const cls = (k) => `input ${err[k] ? '!border-red-500' : ''}`
  const Err = ({ k }) => (err[k] ? <p className="mt-1 text-xs text-red-700">{err[k]}</p> : null)

  if (done) return null
  if (!user) return (
    <div className="container-x py-24 text-center">
      <h1 className="section-title">Login to checkout</h1>
      <Link to="/login" state={{ from: '/checkout' }} className="btn btn-primary mt-6">Login / Register</Link>
    </div>
  )
  if (cart.items.length === 0 && !session) return (
    <div className="container-x py-24 text-center">
      <h1 className="section-title">Your cart is empty</h1>
      <Link to="/shop" className="btn btn-primary mt-6">Start shopping</Link>
    </div>
  )

  const verify = async (payload) => {
    try {
      const { data } = await api.post('/orders/verify-payment/', payload)
      setDone(true)
      await reload()
      nav(`/order-success/${data.id}`, { replace: true })
      return true
    } catch (e) {
      toast(errorMessage(e, 'Payment verification failed'), 'error')
      return false
    }
  }

  const openRazorpay = async (d) => {
    if (!(await loadRazorpay())) { toast('Could not load Razorpay. Check your internet.', 'error'); return }
    new window.Razorpay({
      key: d.key_id, amount: d.amount, currency: d.currency, order_id: d.razorpay_order_id,
      name: site.store_name || 'Handloom Crafts', description: `Order #${d.order_id}`,
      prefill: { name: d.name, email: d.email, contact: d.contact }, theme: { color: '#7a0c22' },
      handler: (resp) => verify(resp),
      modal: { ondismiss: () => toast('Payment cancelled', 'info') },
    }).open()
  }

  const placeOrder = async (e) => {
    e.preventDefault()
    const v = validate(a)
    setErr(v)
    if (Object.keys(v).length) { toast('Please correct the highlighted fields', 'error'); return }
    const address = {
      ...a, full_name: a.full_name.trim(), phone: cleanPhone(a.phone), line1: a.line1.trim(),
      line2: a.line2.trim(), city: a.city.trim(), pincode: a.pincode.trim(),
    }
    setBusy(true)
    try {
      const { data } = await api.post('/orders/checkout/', { address, coupon: cart.coupon_code || undefined })
      if (data.provider === 'razorpay') await openRazorpay(data)
      else setSession(data)
    } catch (err) { toast(errorMessage(err, 'Could not start checkout'), 'error') }
    finally { setBusy(false) }
  }

  return (
    <div className="container-x py-10">
      <h1 className="section-title">Checkout</h1>
      <form onSubmit={placeOrder} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-ink/5 sm:p-8">
          <h2 className="font-display text-xl font-semibold"><i className="fa-solid fa-location-dot mr-2 text-gold" />Delivery address</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1.5 block text-sm font-semibold">Full name *</label><input value={a.full_name} onChange={set('full_name')} maxLength={60} autoComplete="name" className={cls('full_name')} /><Err k="full_name" /></div>
            <div><label className="mb-1.5 block text-sm font-semibold">Phone *</label><input value={a.phone} onChange={(e) => set('phone')({ target: { value: e.target.value.replace(/[^\d+\s-]/g, '') } })} inputMode="tel" maxLength={15} placeholder="10-digit mobile number" autoComplete="tel" className={cls('phone')} /><Err k="phone" /></div>
            <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-semibold">Address line 1 *</label><input value={a.line1} onChange={set('line1')} maxLength={100} placeholder="House no, street" autoComplete="address-line1" className={cls('line1')} /><Err k="line1" /></div>
            <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-semibold">Address line 2</label><input value={a.line2} onChange={set('line2')} maxLength={100} placeholder="Area, landmark" autoComplete="address-line2" className={cls('line2')} /><Err k="line2" /></div>
            <div><label className="mb-1.5 block text-sm font-semibold">City *</label><input value={a.city} onChange={set('city')} maxLength={50} autoComplete="address-level2" className={cls('city')} /><Err k="city" /></div>
            <div><label className="mb-1.5 block text-sm font-semibold">State *</label>
              <select value={a.state} onChange={set('state')} className={cls('state')}>{STATES.map((s) => <option key={s}>{s}</option>)}</select><Err k="state" /></div>
            <div><label className="mb-1.5 block text-sm font-semibold">Pincode *</label><input value={a.pincode} onChange={(e) => set('pincode')({ target: { value: e.target.value.replace(/\D/g, '').slice(0, 6) } })} inputMode="numeric" maxLength={6} placeholder="6-digit pincode" autoComplete="postal-code" className={cls('pincode')} /><Err k="pincode" /></div>
          </div>
        </div>

        <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gold/20 lg:sticky lg:top-32">
          <h2 className="font-display text-xl font-semibold">Order summary</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {cart.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-gold-light/50">{i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}</div>
                <div className="flex-1 text-sm"><p className="line-clamp-1 font-semibold">{i.name}</p><p className="text-xs text-ink/50">Qty {i.quantity}</p></div>
                <span className="text-sm font-semibold">{money(i.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-3 border-t border-ink/10 pt-5 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
            {cart.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount ({cart.coupon_code})</dt><dd>− {money(cart.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{cart.shipping > 0 ? money(cart.shipping) : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-4 text-lg font-semibold"><dt>Total</dt><dd className="text-brand">{money(cart.total)}</dd></div>
          </dl>
          <button disabled={busy} className="btn btn-primary mt-6 w-full">{busy ? 'Please wait…' : <>Pay {money(cart.total)} <i className="fa-solid fa-lock" /></>}</button>
          <p className="mt-3 text-center text-xs text-ink/50"><i className="fa-solid fa-shield-halved mr-1" />Secure, server-verified payment</p>
          <p className="mt-2 text-center text-xs text-ink/50">
            By paying you agree to our{' '}
            <Link to="/refund-policy" target="_blank" className="font-semibold text-brand underline">Refund &amp; Cancellation Policy</Link>.
          </p>
          <Link to="/cart" className="mt-2 block text-center text-sm text-ink/60 hover:text-brand">Edit cart</Link>
        </aside>
      </form>

      {session && <PayModal session={session} onClose={() => setSession(null)} onPaid={verify} />}
    </div>
  )
}