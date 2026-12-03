import { useState } from 'react'
import api, { errorMessage } from '../api'
import { useAuth, useSite, useToast } from '../context.jsx'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const NAME_RE = /^\p{L}[\p{L}\s.'-]{1,59}$/u

// "+91 98765 43210" / "098765-43210" -> "9876543210"
const cleanPhone = (v) => {
  let d = v.replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2)
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  return d
}

function validate(f) {
  const e = {}
  const name = f.name.trim()
  if (!name) e.name = 'Please enter your name'
  else if (!NAME_RE.test(name)) e.name = 'Name can contain only letters (2 to 60 characters)'

  const email = f.email.trim()
  if (!email) e.email = 'Please enter your email'
  else if (!EMAIL_RE.test(email)) e.email = 'Enter a valid email address'

  if (f.phone.trim() && !/^[6-9]\d{9}$/.test(cleanPhone(f.phone))) e.phone = 'Enter a valid 10-digit mobile number'

  const subject = f.subject.trim()
  if (!subject) e.subject = 'Please enter a subject'
  else if (subject.length < 3) e.subject = 'Subject must be at least 3 characters'
  else if (subject.length > 120) e.subject = 'Subject can be at most 120 characters'

  const msg = f.message.trim()
  if (!msg) e.message = 'Please write your message'
  else if (msg.length < 10) e.message = 'Message must be at least 10 characters'
  else if (msg.length > 1000) e.message = 'Message can be at most 1000 characters'
  return e
}

export default function Contact() {
  const site = useSite()
  const { user } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', phone: '', subject: '', message: '' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (err[k]) setErr({ ...err, [k]: '' }) }
  const cls = (k) => `input ${err[k] ? '!border-red-500' : ''}`
  const Err = ({ k }) => (err[k] ? <p className="mt-1 text-xs text-red-700">{err[k]}</p> : null)

  const submit = async (e) => {
    e.preventDefault()
    const v = validate(f)
    setErr(v)
    if (Object.keys(v).length) { toast('Please correct the highlighted fields', 'error'); return }
    setBusy(true)
    try {
      await api.post('/contact/', {
        name: f.name.trim(), email: f.email.trim(), phone: cleanPhone(f.phone),
        subject: f.subject.trim(), message: f.message.trim(),
      })
      setDone(true)
      setF({ ...f, subject: '', message: '' })
    } catch (er) {
      toast(er.response?.status === 429 ? 'Too many messages. Please try again later.' : errorMessage(er), 'error')
    } finally { setBusy(false) }
  }

  const info = [
    ['fa-location-dot', 'Visit us', site.address],
    ['fa-phone', 'Call us', site.contact_phone],
    ['fa-envelope', 'Email us', site.contact_email],
  ].filter((x) => x[2])

  // Google Maps embed (API key vendaam). Address Site settings-la irundhu varum.
  const address = (site.address || '').trim()
  const mapQ = encodeURIComponent(address)

  return (
    <div className="container-x py-12">
      <p className="eyebrow">We would love to hear from you</p>
      <h1 className="section-title mt-2">Contact us</h1>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="h-fit rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/5 sm:p-8">
          {done ? (
            <div className="py-10 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700"><i className="fa-solid fa-check" /></span>
              <h2 className="mt-5 font-display text-2xl font-semibold">Message sent</h2>
              <p className="mt-2 text-ink/60">Thank you! We will get back to you soon.</p>
              <button onClick={() => setDone(false)} className="btn btn-outline mt-6">Send another message</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
              <div><label className="mb-1.5 block text-sm font-semibold">Name *</label><input value={f.name} onChange={set('name')} maxLength={60} className={cls('name')} /><Err k="name" /></div>
              <div><label className="mb-1.5 block text-sm font-semibold">Email *</label><input type="email" value={f.email} onChange={set('email')} className={cls('email')} /><Err k="email" /></div>
              <div><label className="mb-1.5 block text-sm font-semibold">Phone</label><input value={f.phone} onChange={set('phone')} maxLength={15} inputMode="tel" placeholder="10-digit mobile number" className={cls('phone')} /><Err k="phone" /></div>
              <div><label className="mb-1.5 block text-sm font-semibold">Subject *</label><input value={f.subject} onChange={set('subject')} maxLength={120} className={cls('subject')} /><Err k="subject" /></div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-semibold">Message *</label>
                <textarea rows={6} maxLength={1000} value={f.message} onChange={set('message')} className={`${cls('message')} resize-none`} />
                <div className="flex justify-between"><Err k="message" /><span className="ml-auto mt-1 text-xs text-ink/40">{f.message.length}/1000</span></div>
              </div>
              <div className="sm:col-span-2"><button disabled={busy} className="btn btn-primary">{busy ? 'Sending…' : 'Send message'} <i className="fa-solid fa-paper-plane" /></button></div>
            </form>
          )}
        </div>

        <div className="space-y-4">
          {info.map(([icon, t, v]) => (
            <div key={t} className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gold/20">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold-light text-brand"><i className={`fa-solid ${icon}`} /></span>
              <div><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-ink/65">{v}</p></div>
            </div>
          ))}

          {address && (
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gold/20">
              <iframe
                title={`${site.store_name || 'Store'} location on Google Maps`}
                src={`https://www.google.com/maps?q=${mapQ}&output=embed`}
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <a href={`https://www.google.com/maps/search/?api=1&query=${mapQ}`} target="_blank" rel="noreferrer"
                className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-brand hover:bg-cream">
                <i className="fa-solid fa-diamond-turn-right" />Get directions
              </a>
            </div>
          )}

          {site.whatsapp && (
            <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer" className="btn btn-gold w-full"><i className="fa-brands fa-whatsapp text-lg" /> Chat on WhatsApp</a>
          )}
        </div>
      </div>
    </div>
  )
}