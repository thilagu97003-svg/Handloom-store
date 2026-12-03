import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api, { errorMessage } from './api'

const SiteCtx = createContext({})
const AuthCtx = createContext({})
const CartCtx = createContext({})
const ToastCtx = createContext(() => {})

export const useSite = () => useContext(SiteCtx)
export const useAuth = () => useContext(AuthCtx)
export const useCart = () => useContext(CartCtx)
export const useToast = () => useContext(ToastCtx)

const EMPTY_CART = {
  items: [], subtotal: 0, discount: 0, shipping: 0, total: 0, coupon_code: null, coupon_message: '',
}

function ToastProvider({ children }) {
  const [list, setList] = useState([])
  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setList((l) => [...l, { id, message, type }])
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3200)
  }, [])
  const colors = { success: 'bg-emerald-700', error: 'bg-red-700', info: 'bg-ink' }
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed bottom-24 right-5 z-[100] flex flex-col gap-2">
        {list.map((t) => (
          <div key={t.id} className={`${colors[t.type] || colors.info} fade-up rounded-lg px-4 py-3 text-sm text-white shadow-lg`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

function SiteProvider({ children }) {
  const [site, setSite] = useState({})
  useEffect(() => {
    api.get('/site-settings/').then(({ data }) => {
      setSite(data)
      if (data.store_name) document.title = `${data.store_name} | ${data.tagline || 'Handloom'}`
    }).catch(() => {})
  }, [])
  return <SiteCtx.Provider value={site}>{children}</SiteCtx.Provider>
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
  })

  const clear = () => {
    localStorage.removeItem('access'); localStorage.removeItem('refresh'); localStorage.removeItem('user')
    setUser(null)
  }
  const setSession = ({ access, refresh, user }) => {
    localStorage.setItem('access', access)
    localStorage.setItem('refresh', refresh)
    localStorage.setItem('user', JSON.stringify(user))
    setUser(user)
  }
  const logout = async () => {
    try { await api.post('/auth/logout/', { refresh: localStorage.getItem('refresh') }) } catch { /* ignore */ }
    clear()
  }
  useEffect(() => {
    window.addEventListener('auth:logout', clear)
    return () => window.removeEventListener('auth:logout', clear)
  }, [])

  return <AuthCtx.Provider value={{ user, setSession, logout }}>{children}</AuthCtx.Provider>
}

function CartProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState(EMPTY_CART)
  const [coupon, setCoupon] = useState(() => sessionStorage.getItem('coupon') || '')

  const load = useCallback(async () => {
    if (!user) { setCart(EMPTY_CART); return }
    try {
      const { data } = await api.get('/cart/', { params: coupon ? { coupon } : {} })
      setCart(data)
    } catch { /* ignore */ }
  }, [user, coupon])

  useEffect(() => { load() }, [load])

  const add = async (productId, quantity = 1) => {
    if (!user) return { needLogin: true }
    try {
      const { data } = await api.post('/cart/add/', { product_id: productId, quantity, coupon })
      setCart(data)
      return { ok: true }
    } catch (e) { return { error: errorMessage(e, 'Could not add to cart') } }
  }
  const updateQty = async (itemId, quantity) => {
    try {
      const { data } = await api.patch(`/cart/items/${itemId}/`, { quantity, coupon })
      setCart(data)
      return {}
    } catch (e) { return { error: errorMessage(e) } }
  }
  const remove = async (itemId) => {
    try {
      const { data } = await api.delete(`/cart/items/${itemId}/`, { params: coupon ? { coupon } : {} })
      setCart(data)
    } catch { /* ignore */ }
  }
  const applyCoupon = async (code) => {
    try {
      const { data } = await api.post('/cart/apply-coupon/', { code })
      setCoupon(data.coupon_code)
      sessionStorage.setItem('coupon', data.coupon_code)
      setCart(data)
      return { ok: true }
    } catch (e) { return { error: errorMessage(e, 'Invalid coupon') } }
  }
  const removeCoupon = () => { setCoupon(''); sessionStorage.removeItem('coupon') }

  const count = cart.items.reduce((n, i) => n + i.quantity, 0)
  return (
    <CartCtx.Provider value={{ cart, count, coupon, add, updateQty, remove, applyCoupon, removeCoupon, reload: load }}>
      {children}
    </CartCtx.Provider>
  )
}

export function AppProviders({ children }) {
  return (
    <ToastProvider>
      <SiteProvider>
        <AuthProvider>
          <CartProvider>{children}</CartProvider>
        </AuthProvider>
      </SiteProvider>
    </ToastProvider>
  )
}
