import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth, useCart, useSite, useToast } from '../context.jsx'
import { API_URL } from '../api'
import { useWishlist } from '../wishlist.jsx'
import Logo from './Logo.jsx'
import AnnouncementBar from './AnnouncementBar.jsx'

export default function Navbar() {
  const site = useSite()
  const { user, logout } = useAuth()
  const { count } = useCart()
  const { count: wishCount } = useWishlist()
  const toast = useToast()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')

  const link = ({ isActive }) =>
    `text-sm font-medium transition hover:text-brand ${isActive ? 'text-brand' : 'text-ink/80'}`

  const search = (e) => {
    e.preventDefault()
    nav(`/shop?search=${encodeURIComponent(q.trim())}`)
    setOpen(false)
  }
  const doLogout = async () => { await logout(); setMenu(false); toast('Logged out', 'info'); nav('/') }

  return (
    <header className="sticky top-0 z-50 shadow-sm">
      {site.announcement && <AnnouncementBar text={site.announcement} />}
      <div className="border-b border-gold/20 bg-cream/95 backdrop-blur">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2">
            {site.logo
              ? <img src={site.logo} alt="" className="h-9 w-9 rounded-full object-cover" />
              : <Logo className="h-11 w-11 text-brand" />}
           <span className="leading-tight">
          <span className="block font-display text-2xl font-semibold text-brand">{site.store_name || 'Handloom Crafts'}</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Handwoven in Tamil Nadu</span>
        </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <NavLink to="/" end className={link}>Home</NavLink>
            <NavLink to="/shop" className={link}>Shop</NavLink>
            <NavLink to="/about" className={link}>About</NavLink>
            <NavLink to="/blog" className={link}>Blog</NavLink>
            <NavLink to="/contact" className={link}>Contact</NavLink>
            {user && <NavLink to="/orders" className={link}>My Orders</NavLink>}
          </nav>

          <div className="flex items-center gap-3">
            <form onSubmit={search} className="relative hidden lg:block">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sarees, cotton…"
                className="w-56 rounded-full border border-ink/15 bg-white py-2 pl-4 pr-10 text-sm outline-none focus:border-brand" />
              <button className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50" aria-label="Search">
                <i className="fa-solid fa-magnifying-glass" />
              </button>
            </form>

            <Link to="/wishlist" className="relative grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-gold-light/60" aria-label="Wishlist">
              <i className="fa-regular fa-heart text-lg" />
              {wishCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-semibold text-white">{wishCount}</span>
              )}
            </Link>

            <Link to="/cart" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-gold-light/60" aria-label="Cart">
              <i className="fa-solid fa-bag-shopping text-lg" />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-semibold text-white">{count}</span>
              )}
            </Link>

            {user ? (
              <div className="relative">
                <button onClick={() => setMenu(!menu)} className="grid h-10 w-10 place-items-center rounded-full bg-brand text-sm font-semibold text-white" aria-label="Account">
                  {(user.name || user.email)[0].toUpperCase()}
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-gold/20 bg-white shadow-xl" onClick={() => setMenu(false)}>
                    <div className="border-b border-ink/10 px-4 py-3 text-xs text-ink/60">{user.email}</div>
                    <Link to="/orders" className="block px-4 py-2.5 text-sm hover:bg-cream"><i className="fa-solid fa-box mr-2 text-gold" />My Orders</Link>
                    <Link to="/wishlist" className="block px-4 py-2.5 text-sm hover:bg-cream"><i className="fa-regular fa-heart mr-2 text-gold" />Wishlist</Link>
                    {user.is_staff && (
                      <a href={`${API_URL}/admin/`} target="_blank" rel="noreferrer" className="block px-4 py-2.5 text-sm hover:bg-cream"><i className="fa-solid fa-gauge mr-2 text-gold" />Admin Panel</a>
                    )}
                    <button onClick={doLogout} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-cream"><i className="fa-solid fa-right-from-bracket mr-2 text-gold" />Logout</button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-gold-light/60" aria-label="Login">
                <i className="fa-regular fa-user text-lg" />
              </Link>
            )}

            <button className="grid h-10 w-10 place-items-center md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
              <i className={`fa-solid ${open ? 'fa-xmark' : 'fa-bars'} text-xl`} />
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-gold/20 bg-cream px-4 pb-4 md:hidden" onClick={() => setOpen(false)}>
            <form onSubmit={search} className="py-3" onClick={(e) => e.stopPropagation()}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input" />
            </form>
            <div className="flex flex-col gap-1">
              <NavLink to="/" end className="py-2 font-medium">Home</NavLink>
              <NavLink to="/shop" className="py-2 font-medium">Shop</NavLink>
              <NavLink to="/about" className="py-2 font-medium">About</NavLink>
              <NavLink to="/blog" className="py-2 font-medium">Blog</NavLink>
              <NavLink to="/contact" className="py-2 font-medium">Contact</NavLink>
              <NavLink to="/wishlist" className="py-2 font-medium">Wishlist</NavLink>
              {user && <NavLink to="/orders" className="py-2 font-medium">My Orders</NavLink>}
              {!user && <NavLink to="/login" className="py-2 font-medium text-brand">Login / Register</NavLink>}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}