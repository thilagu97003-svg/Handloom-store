import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../api'
import { useAuth, useSite, useToast } from '../context.jsx'

export default function Login() {
  const site = useSite()
  const { user, setSession } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const from = useLocation().state?.from || '/'

  const [mode, setMode] = useState('login') // login | register | otp
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [wait, setWait] = useState(0)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  if (user) return <Navigate to={from} replace />

  const run = async (fn) => {
    setError(''); setBusy(true)
    try { await fn() } catch (e) { setError(errorMessage(e)) } finally { setBusy(false) }
  }

  const login = (e) => { e.preventDefault(); run(async () => {
    await api.post('/auth/login/', { email: f.email, password: f.password })
    setMode('otp'); setCode(''); setWait(30)
    toast('Verification code sent to your email', 'info')
  }) }

  const register = (e) => { e.preventDefault(); run(async () => {
    await api.post('/auth/register/', { name: f.name, email: f.email, phone: f.phone, password: f.password })
    toast('Account created. Please login.')
    setMode('login')
  }) }

  const verify = (e) => { e.preventDefault(); run(async () => {
    const { data } = await api.post('/auth/verify-otp/', { email: f.email, code })
    setSession(data)
    toast(`Welcome, ${data.user.name || data.user.email}!`)
    nav(from, { replace: true })
  }) }

  const resend = () => run(async () => {
    await api.post('/auth/resend-otp/', { email: f.email })
    setWait(30); toast('A new code has been sent', 'info')
  })

  return (
    <div className="grid min-h-[78vh] place-items-center bg-gradient-to-br from-gold-light/40 to-cream px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl ring-1 ring-gold/20">
        <div className="text-center">
          <p className="font-display text-2xl font-semibold text-brand">{site.store_name || 'Handloom Crafts'}</p>
          <h1 className="mt-4 font-display text-3xl font-semibold">
            {mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create account' : 'Verify it’s you'}
          </h1>
          <p className="mt-2 text-sm text-ink/60">
            {mode === 'otp' ? `Enter the 6-digit code sent to ${f.email}` : mode === 'login' ? 'Login with your email and password' : 'Join us for a better shopping experience'}
          </p>
        </div>

        {error && <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><i className="fa-solid fa-circle-exclamation mr-2" />{error}</p>}

        {mode === 'login' && (
          <form onSubmit={login} className="mt-6 space-y-4">
            <input required type="email" placeholder="Email" value={f.email} onChange={set('email')} className="input" autoComplete="email" />
            <input required type="password" placeholder="Password" value={f.password} onChange={set('password')} className="input" autoComplete="current-password" />
            <button disabled={busy} className="btn btn-primary w-full">{busy ? 'Please wait…' : 'Continue'}</button>
            <p className="text-center text-sm text-ink/60">New here? <button type="button" onClick={() => { setError(''); setMode('register') }} className="font-semibold text-brand">Create an account</button></p>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={register} className="mt-6 space-y-4">
            <input required placeholder="Full name" value={f.name} onChange={set('name')} className="input" />
            <input required type="email" placeholder="Email" value={f.email} onChange={set('email')} className="input" />
            <input placeholder="Phone (optional)" value={f.phone} onChange={set('phone')} maxLength={15} className="input" />
            <input required type="password" placeholder="Password (min 8 characters)" value={f.password} onChange={set('password')} className="input" autoComplete="new-password" />
            <button disabled={busy} className="btn btn-primary w-full">{busy ? 'Please wait…' : 'Create account'}</button>
            <p className="text-center text-sm text-ink/60">Already registered? <button type="button" onClick={() => { setError(''); setMode('login') }} className="font-semibold text-brand">Login</button></p>
          </form>
        )}

        {mode === 'otp' && (
          <form onSubmit={verify} className="mt-6 space-y-4">
            <input required inputMode="numeric" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="••••••" className="input text-center font-mono text-2xl tracking-[0.5em]" />
            <button disabled={busy || code.length !== 6} className="btn btn-primary w-full">{busy ? 'Verifying…' : 'Verify & login'}</button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" onClick={() => { setMode('login'); setError('') }} className="text-ink/60 hover:text-brand"><i className="fa-solid fa-arrow-left mr-1" />Back</button>
              <button type="button" disabled={wait > 0 || busy} onClick={resend} className="font-semibold text-brand disabled:text-ink/40">
                {wait > 0 ? `Resend in ${wait}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
