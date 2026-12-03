import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { useSite } from '../context.jsx'
import { money } from '../utils.js'

const CHIPS = ['Show cotton sarees under ₹2000', 'Any coupons available?', 'What are the shipping charges?', 'How can I track my order?']
const WELCOME = { role: 'assistant', content: 'Vanakkam! 👋 I am your shopping assistant. Ask me about our products, offers, coupons, shipping or your orders.' }

export default function ChatWidget() {
  const site = useSite()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('chat') || 'null') || [WELCOME] } catch { return [WELCOME] }
  })
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)

  useEffect(() => {
    sessionStorage.setItem('chat', JSON.stringify(msgs.slice(-30)))
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, open, busy])

  const send = async (t) => {
    const message = (t ?? text).trim()
    if (!message || busy) return
    const history = msgs.filter((m) => m.content !== WELCOME.content).slice(-6).map(({ role, content }) => ({ role, content }))
    setMsgs((m) => [...m, { role: 'user', content: message }])
    setText(''); setBusy(true)
    try {
      const { data } = await api.post('/agent/chat/', { message, history })
      setMsgs((m) => [...m, { role: 'assistant', content: data.answer, products: data.products || [] }])
    } catch (e) {
      const content = e.response?.status === 429 ? 'You are sending messages too fast. Please wait a moment.' : 'Sorry, I could not reach the assistant. Please try again.'
      setMsgs((m) => [...m, { role: 'assistant', content }])
    } finally { setBusy(false) }
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[540px] max-h-[calc(100vh-8rem)] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-ink/10">
          <div className="flex items-center justify-between bg-gradient-to-r from-brand-dark to-brand px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/15"><i className="fa-solid fa-wand-magic-sparkles" /></span>
              <div>
                <p className="font-display text-lg font-semibold leading-tight">{site.store_name || 'Handloom Crafts'} Assistant</p>
                <p className="text-[11px] text-white/70">Answers only about this store</p>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setMsgs([WELCOME])} title="Clear chat" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15"><i className="fa-regular fa-trash-can text-sm" /></button>
              <button onClick={() => setOpen(false)} title="Close" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/15"><i className="fa-solid fa-xmark" /></button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-cream px-4 py-4">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className="max-w-[88%]">
                  <div className={`whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-br-sm bg-brand text-white' : 'rounded-bl-sm bg-white text-ink shadow-sm ring-1 ring-ink/5'}`}>{m.content}</div>
                  {m.products?.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {m.products.map((p) => (
                        <Link key={p.slug} to={`/product/${p.slug}`} onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-xl bg-white p-2 shadow-sm ring-1 ring-ink/5 transition hover:ring-brand">
                          <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-gold-light/50">{p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}</div>
                          <div className="min-w-0 flex-1"><p className="line-clamp-1 text-sm font-semibold">{p.name}</p><p className="text-sm font-semibold text-brand">{money(p.final_price)}</p></div>
                          <i className="fa-solid fa-chevron-right pr-1 text-xs text-ink/30" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start"><div className="flex gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm">
                {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-gold" style={{ animationDelay: `${i * 0.15}s` }} />)}
              </div></div>
            )}
            {msgs.length <= 1 && !busy && (
              <div className="flex flex-wrap gap-2 pt-1">
                {CHIPS.map((c) => <button key={c} onClick={() => send(c)} className="rounded-full border border-brand/40 bg-white px-3 py-1.5 text-xs font-medium text-brand hover:bg-brand hover:text-white">{c}</button>)}
              </div>
            )}
            <div ref={end} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send() }} className="flex gap-2 border-t border-ink/10 bg-white p-3">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Ask about products, offers, orders…" className="input !rounded-full !py-2.5" />
            <button disabled={busy || !text.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white transition hover:bg-brand-dark disabled:opacity-40" aria-label="Send"><i className="fa-solid fa-paper-plane" /></button>
          </form>
        </div>
      )}

      <button onClick={() => setOpen(!open)} aria-label="Open shopping assistant"
        className="fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-xl transition hover:scale-105 hover:bg-brand-dark">
        <i className={`fa-solid ${open ? 'fa-xmark' : 'fa-wand-magic-sparkles'} text-lg`} />
        <span className="hidden sm:inline">{open ? 'Close' : 'Ask AI'}</span>
      </button>
    </>
  )
}
