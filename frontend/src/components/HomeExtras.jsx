import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function Stars({ n }) {
  return (
    <div className="flex gap-0.5 text-gold">
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={`${i <= n ? 'fa-solid' : 'fa-regular'} fa-star text-sm`} />)}
    </div>
  )
}

export function BlogCard({ post }) {
  return (
    <Link to={`/blog/${post.slug}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/5 transition hover:-translate-y-1 hover:shadow-xl">
      <div className="aspect-[16/10] overflow-hidden bg-gold-light/50">
        {post.image && <img src={post.image} alt={post.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
      </div>
      <div className="p-5">
        <p className="text-xs text-ink/50">{fmtDate(post.created_at)} · {post.read_minutes} min read</p>
        <h3 className="mt-2 font-display text-xl font-semibold leading-snug group-hover:text-brand">{post.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-ink/65">{post.excerpt}</p>
        <span className="mt-4 inline-block text-sm font-semibold text-brand">Read more <i className="fa-solid fa-arrow-right ml-1" /></span>
      </div>
    </Link>
  )
}

export function Testimonials() {
  const [items, setItems] = useState([])
  useEffect(() => { api.get('/testimonials/').then((r) => setItems(r.data)).catch(() => {}) }, [])
  if (!items.length) return null
  return (
    <section className="mt-20 bg-gold-light/40 py-16">
      <div className="container-x">
        <div className="text-center">
          <p className="eyebrow">Testimonials</p>
          <h2 className="section-title mt-2">What our customers say</h2>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((t) => (
            <figure key={t.id} className="flex flex-col rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gold/20">
              <i className="fa-solid fa-quote-left text-2xl text-gold/60" />
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink/75">{t.text}</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-brand font-semibold text-white">{t.name[0]}</span>
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-ink/50">{t.location}</p>
                  <div className="mt-1"><Stars n={t.rating} /></div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

export function BlogPreview() {
  const [posts, setPosts] = useState([])
  useEffect(() => { api.get('/blog/').then((r) => setPosts(r.data.slice(0, 3))).catch(() => {}) }, [])
  if (!posts.length) return null
  return (
    <section className="container-x mt-20">
      <div className="flex items-end justify-between">
        <div><p className="eyebrow">From our journal</p><h2 className="section-title mt-2">Stories from the loom</h2></div>
        <Link to="/blog" className="hidden text-sm font-semibold text-brand sm:block">All articles <i className="fa-solid fa-arrow-right ml-1" /></Link>
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {posts.map((p) => <BlogCard key={p.id} post={p} />)}
      </div>
    </section>
  )
}
