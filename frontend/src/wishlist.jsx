import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from './api'
import { useAuth, useToast } from './context.jsx'

const Ctx = createContext({ items: [], has: () => false, toggle: async () => ({}), count: 0 })
export const useWishlist = () => useContext(Ctx)

export function WishlistProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState([])

  const load = useCallback(() => {
    if (!user) { setItems([]); return }
    api.get('/wishlist/').then((r) => setItems(r.data)).catch(() => {})
  }, [user])
  useEffect(() => { load() }, [load])

  const has = (id) => items.some((i) => i.id === id)

  // product = full product object (needed so the wishlist updates instantly)
  const toggle = async (product) => {
    if (!user) return { needLogin: true }
    try {
      const { data } = await api.post('/wishlist/toggle/', { product_id: product.id })
      setItems((prev) => (data.wishlisted ? [product, ...prev.filter((i) => i.id !== product.id)] : prev.filter((i) => i.id !== product.id)))
      toast(data.wishlisted ? 'Added to wishlist' : 'Removed from wishlist')
      return { wishlisted: data.wishlisted }
    } catch {
      toast('Could not update wishlist', 'error')
      return { error: true }
    }
  }

  return <Ctx.Provider value={{ items, has, toggle, count: items.length, reload: load }}>{children}</Ctx.Provider>
}