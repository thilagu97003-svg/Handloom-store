import { useState } from 'react'
import api, { errorMessage } from '../api'
import { money } from '../utils.js'

const BANKS = [['SBI', 'State Bank of India'], ['HDFC', 'HDFC Bank'], ['ICICI', 'ICICI Bank'], ['AXIS', 'Axis Bank'], ['FAIL', 'Test Failing Bank']]
const TABS = [['card', 'Card', 'fa-credit-card'], ['upi', 'UPI', 'fa-mobile-screen'], ['netbanking', 'Netbanking', 'fa-building-columns']]

export default function PayModal({ session, onClose, onPaid }) {
  const [method, setMethod] = useState('card')
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '' })
  const [upi, setUpi] = useState('')
  const [bank, setBank] = useState('')
  const [status, setStatus] = useState('idle') // idle | processing | success | failed
  const [error, setError] = useState('')
  const busy = status === 'processing' || status === 'success'

  const setNum = (v) => setCard({ ...card, number: v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim() })
  const setExp = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 4)
    setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d })
  }
  const fillCard = (number) => setCard({ number, expiry: '12/30', cvv: '123' })

  const pay = async () => {
    setError(''); setStatus('processing')
    await new Promise((r) => setTimeout(r, 1200)) // feels like a real bank round-trip
    try {
      const { data } = await api.post('/orders/mock-pay/', {
        razorpay_order_id: session.razorpay_order_id, method,
        card_number: card.number, expiry: card.expiry, cvv: card.cvv, upi_id: upi, bank,
      })
      if (!data.success) { setStatus('failed'); setError(data.error || 'Payment failed'); return }
      setStatus('success')
      const ok = await onPaid({
        razorpay_order_id: data.razorpay_order_id,
        razorpay_payment_id: data.razorpay_payment_id,
        razorpay_signature: data.razorpay_signature,
      })
      if (!ok) { setStatus('failed'); setError('We could not confirm the payment. Please try again.') }
    } catch (e) { setStatus('failed'); setError(errorMessage(e, 'Payment failed')) }
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/60 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-gradient-to-r from-brand-dark to-brand px-6 py-5 text-white">
          <div>
            <p className="flex items-center gap-2 font-display text-xl font-semibold">
              <i className="fa-solid fa-shield-halved text-gold-light" /> Handloom Pay
              <span className="rounded bg-gold px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider">Test mode</span>
            </p>
            <p className="mt-1 text-xs text-white/70">Order #{session.order_id} · simulated payment, no real money</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/70">Amount</p>
            <p className="text-2xl font-semibold">{money(session.amount / 100)}</p>
          </div>
        </div>

        {status === 'success' ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700"><i className="fa-solid fa-check" /></span>
            <p className="mt-5 font-display text-2xl font-semibold">Payment successful</p>
            <p className="mt-1 text-sm text-ink/60">Confirming your order…</p>
          </div>
        ) : (
          <div className="p-6">
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-cream p-1">
              {TABS.map(([k, l, icon]) => (
                <button key={k} disabled={busy} onClick={() => { setMethod(k); setError(''); setStatus('idle') }}
                  className={`rounded-lg px-2 py-2.5 text-sm font-semibold transition ${method === k ? 'bg-white text-brand shadow' : 'text-ink/60'}`}>
                  <i className={`fa-solid ${icon} mr-1.5`} />{l}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-3">
              {method === 'card' && (<>
                <input value={card.number} onChange={(e) => setNum(e.target.value)} placeholder="Card number" inputMode="numeric" className="input font-mono tracking-wider" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={card.expiry} onChange={(e) => setExp(e.target.value)} placeholder="MM/YY" inputMode="numeric" className="input font-mono" />
                  <input value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="CVV" type="password" inputMode="numeric" className="input font-mono" />
                </div>
                <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-semibold">Test cards</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => fillCard('4111 1111 1111 1111')} className="rounded-full border border-amber-400 px-3 py-1 hover:bg-amber-100">✔ Success · 4111 1111 1111 1111</button>
                    <button type="button" onClick={() => fillCard('4000 0000 0000 0002')} className="rounded-full border border-amber-400 px-3 py-1 hover:bg-amber-100">✖ Declined · 4000 0000 0000 0002</button>
                  </div>
                  <p className="mt-2 text-amber-800/80">Expiry 12/30 · CVV 123 (click a card to auto-fill)</p>
                </div>
              </>)}

              {method === 'upi' && (<>
                <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="UPI ID" className="input" />
                <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-semibold">Test UPI IDs</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setUpi('success@test')} className="rounded-full border border-amber-400 px-3 py-1 hover:bg-amber-100">✔ success@test</button>
                    <button type="button" onClick={() => setUpi('fail@test')} className="rounded-full border border-amber-400 px-3 py-1 hover:bg-amber-100">✖ fail@test</button>
                  </div>
                </div>
              </>)}

              {method === 'netbanking' && (<>
                <select value={bank} onChange={(e) => setBank(e.target.value)} className="input">
                  <option value="">Select your bank</option>
                  {BANKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Any bank succeeds. Choose “Test Failing Bank” to see a failed payment.</p>
              </>)}
            </div>

            {status === 'failed' && error && (
              <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><i className="fa-solid fa-circle-xmark mr-2" />{error} <span className="text-red-500">You can try again.</span></p>
            )}

            <button onClick={pay} disabled={busy} className="btn btn-primary mt-5 w-full">
              {status === 'processing' ? <><i className="fa-solid fa-spinner fa-spin" /> Processing…</> : <>Pay {money(session.amount / 100)}</>}
            </button>
            <button onClick={onClose} disabled={busy} className="mt-3 w-full text-center text-sm text-ink/50 hover:text-brand disabled:opacity-40">Cancel payment</button>
          </div>
        )}
      </div>
    </div>
  )
}
