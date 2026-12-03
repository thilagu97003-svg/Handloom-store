import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api'
import ProductCard from '../components/ProductCard.jsx'

export default function Shop() {
  const [sp, setSp] = useSearchParams()
  const category = sp.get('category') || ''
  const search = sp.get('search') || ''
  const sort = sp.get('sort') || ''
  const minP = sp.get('min_price') || ''
  const maxP = sp.get('max_price') || ''

  const [cats, setCats] = useState([])
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [min, setMin] = useState(minP)
  const [max, setMax] = useState(maxP)
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => { api.get('/categories/').then((r) => setCats(r.data)).catch(() => {}) }, [])

  useEffect(() => {
    setLoading(true)
    api.get('/products/', { params: { category, search, sort, min_price: minP, max_price: maxP } })
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
    setMin(minP); setMax(maxP)
  }, [category, search, sort, minP, maxP])

  const set = (k, v) => {
    const n = new URLSearchParams(sp)
    if (v) n.set(k, v); else n.delete(k)
    setSp(n)
  }
  const applyPrice = () => {
    const n = new URLSearchParams(sp)
    min ? n.set('min_price', min) : n.delete('min_price')
    max ? n.set('max_price', max) : n.delete('max_price')
    setSp(n)
  }
  const clearAll = () => setSp({})
  const activeCat = cats.find((c) => c.slug === category)

  const filters = (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 font-semibold">Category</h3>
        <div className="flex flex-wrap gap-2 lg:flex-col lg:items-start">
          <button onClick={() => set('category', '')}
            className={`rounded-full px-4 py-1.5 text-sm transition ${!category ? 'bg-brand text-white' : 'bg-white ring-1 ring-ink/15 hover:ring-brand'}`}>All</button>
          {cats.map((c) => (
            <button key={c.id} onClick={() => set('category', c.slug)}
              className={`rounded-full px-4 py-1.5 text-sm transition ${category === c.slug ? 'bg-brand text-white' : 'bg-white ring-1 ring-ink/15 hover:ring-brand'}`}>{c.name}</button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-3 font-semibold">Price (₹)</h3>
        <div className="flex items-center gap-2">
          <input type="number" min="0" value={min} onChange={(e) => setMin(e.target.value)} placeholder="Min" className="input !px-3" />
          <span className="text-ink/40">–</span>
          <input type="number" min="0" value={max} onChange={(e) => setMax(e.target.value)} placeholder="Max" className="input !px-3" />
        </div>
        <button onClick={applyPrice} className="btn btn-outline mt-3 w-full !py-2">Apply</button>
      </div>
      {(category || search || minP || maxP || sort) && (
        <button onClick={clearAll} className="text-sm font-semibold text-brand underline">Clear all filters</button>
      )}
    </div>
  )

  return (
    <div className="container-x py-10">
      <div className="mb-8">
        <p className="eyebrow">Collection</p>
        <h1 className="section-title mt-2">{activeCat ? activeCat.name : search ? `Results for “${search}”` : 'All products'}</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">{filters}</aside>

        <div>
          <div className="mb-6 flex items-center justify-between gap-3">
            <p className="text-sm text-ink/60">{loading ? 'Loading…' : `${items.length} product${items.length === 1 ? '' : 's'}`}</p>
            <div className="flex items-center gap-3">
              <button onClick={() => setShowFilters(!showFilters)} className="btn btn-outline !px-4 !py-2 lg:hidden">
                <i className="fa-solid fa-sliders" /> Filters
              </button>
              <select value={sort} onChange={(e) => set('sort', e.target.value)} className="input !w-auto !py-2">
                <option value="">Newest</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </div>
          </div>

          {showFilters && <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm lg:hidden">{filters}</div>}

          {!loading && items.length === 0 ? (
            <div className="rounded-2xl bg-white p-14 text-center shadow-sm">
              <i className="fa-regular fa-face-frown text-4xl text-gold" />
              <p className="mt-4 font-semibold">No products found</p>
              <button onClick={clearAll} className="btn btn-primary mt-5">Clear filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 xl:grid-cols-3">
              {items.map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
