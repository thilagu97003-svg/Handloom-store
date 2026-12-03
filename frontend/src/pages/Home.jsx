import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { useSite, useToast } from '../context.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { money } from '../utils.js'
import { BlogPreview, Testimonials } from '../components/HomeExtras.jsx'

function Hero({ banners, site }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (banners.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 5500)
    return () => clearInterval(t)
  }, [banners.length])

  return (
    <section className="relative h-[72vh] min-h-[460px] overflow-hidden bg-brand-dark">
      {banners.map((b, idx) => (
        <img key={b.id} src={b.image} alt={b.title}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${idx === i ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent" />
      <div className="container-x relative flex h-full items-center">
        <div className="fade-up max-w-xl text-white">
          <p className="eyebrow !text-gold-light">{banners[i]?.title || 'Handloom Crafts'}</p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-6xl">
            {site.hero_title || 'Timeless Handloom, Crafted by Hand'}
          </h1>
          <p className="mt-5 text-base text-white/85 sm:text-lg">
            {site.hero_subtitle || banners[i]?.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className="btn btn-gold">Shop now <i className="fa-solid fa-arrow-right" /></Link>
            <Link to="/shop?category=sarees" className="btn border border-white/60 text-white hover:bg-white hover:text-brand">Explore sarees</Link>
          </div>
        </div>
      </div>
      {banners.length > 1 && (
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
          {banners.map((b, idx) => (
            <button key={b.id} onClick={() => setI(idx)} aria-label={`Slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${idx === i ? 'w-8 bg-gold' : 'w-2 bg-white/60'}`} />
          ))}
        </div>
      )}
    </section>
  )
}

export default function Home() {
  const site = useSite()
  const toast = useToast()
  const [banners, setBanners] = useState([])
  const [cats, setCats] = useState([])
  const [featured, setFeatured] = useState([])
  const [coupons, setCoupons] = useState([])
  const [offers, setOffers] = useState([])

  useEffect(() => {
    api.get('/banners/').then((r) => setBanners(r.data)).catch(() => {})
    api.get('/categories/').then((r) => setCats(r.data)).catch(() => {})
    api.get('/products/', { params: { featured: 1 } }).then((r) => setFeatured(r.data.slice(0, 8))).catch(() => {})
    api.get('/coupons/').then((r) => setCoupons(r.data)).catch(() => {})
    api.get('/offers/').then((r) => setOffers(r.data)).catch(() => {})
  }, [])

  const copy = (code) => {
    navigator.clipboard?.writeText(code)
    toast(`Coupon ${code} copied`)
  }

  const perks = [
    ['fa-hand', 'Handwoven authenticity', 'Made on traditional looms by skilled weavers'],
    ['fa-ruler-combined', 'Full fabric details', 'Fabric, weave, GSM and care on every product'],
    ['fa-shield-halved', 'Secure payments', 'Server-verified, signed payment flow'],
    ['fa-truck-fast', 'Order tracking', 'Follow your order from packing to delivery'],
  ]

  return (
    <>
      <Hero banners={banners} site={site} />

      <section className="container-x -mt-10 relative z-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {perks.map(([icon, t, d]) => (
          <div key={t} className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-md ring-1 ring-gold/15">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold-light text-brand"><i className={`fa-solid ${icon}`} /></span>
            <div><h3 className="font-semibold">{t}</h3><p className="mt-1 text-xs leading-relaxed text-ink/60">{d}</p></div>
          </div>
        ))}
      </section>

      <section className="container-x mt-20">
        <p className="eyebrow">Browse</p>
        <h2 className="section-title mt-2">Shop by category</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-5">
          {cats.map((c) => (
            <Link key={c.id} to={`/shop?category=${c.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-gold-light">
              {c.image && <img src={c.image} alt={c.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <span className="absolute bottom-4 left-4 right-4 font-display text-lg font-semibold text-white">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x mt-20">
        <div className="flex items-end justify-between">
          <div><p className="eyebrow">Handpicked</p><h2 className="section-title mt-2">Featured products</h2></div>
          <Link to="/shop" className="hidden text-sm font-semibold text-brand sm:block">View all <i className="fa-solid fa-arrow-right ml-1" /></Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {featured.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </section>

      {(coupons.length > 0 || offers.length > 0) && (
        <section className="mt-20 bg-brand py-16 text-white">
          <div className="container-x">
            <p className="eyebrow !text-gold-light">Save more</p>
            <h2 className="section-title mt-2 !text-white">Offers &amp; coupons</h2>

            {offers.length > 0 && (
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {offers.map((o) => (
                  <div key={o.id} className="rounded-2xl border border-white/20 bg-white/10 p-6">
                    <span className="rounded-full bg-gold px-3 py-1 text-xs font-semibold">{o.discount_percent}% OFF{o.category ? ` · ${o.category}` : ''}</span>
                    <h3 className="mt-3 font-display text-xl font-semibold">{o.title}</h3>
                    <p className="mt-1 text-sm text-white/75">{o.description}</p>
                    <p className="mt-3 text-xs text-gold-light">Valid till {new Date(o.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {coupons.map((c) => (
                <div key={c.code} className="flex items-center justify-between gap-4 rounded-2xl bg-cream p-5 text-ink">
                  <div>
                    <p className="inline-block rounded border-2 border-dashed border-brand px-3 py-1 font-mono text-lg font-bold tracking-widest text-brand">{c.code}</p>
                    <p className="mt-2 text-sm">{c.description}</p>
                    <p className="mt-1 text-xs text-ink/50">Min order {money(c.min_order)}</p>
                  </div>
                  <button onClick={() => copy(c.code)} className="btn btn-primary !px-4 !py-2 text-xs">Copy</button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {site.about_text && (
        <section className="container-x mt-20 grid items-center gap-10 md:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-gold-light">
            {banners[0] && <img src={banners[0].image} alt="" className="h-full w-full object-cover" />}
          </div>
          <div>
            <p className="eyebrow">Our story</p>
            <h2 className="section-title mt-2">Woven with tradition</h2>
            <p className="mt-5 leading-relaxed text-ink/70">{site.about_text}</p>
            <Link to="/contact" className="btn btn-outline mt-6">Get in touch</Link>
          </div>
        </section>
      )}
      <Testimonials />
      <BlogPreview />
    </>
  )
}
