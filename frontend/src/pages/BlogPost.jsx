import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api'
import { fmtDate } from '../components/HomeExtras.jsx'

export default function BlogPost() {
  const { slug } = useParams()
  const [post, setPost] = useState(null)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    setPost(null); setMissing(false)
    api.get(`/blog/${slug}/`).then((r) => setPost(r.data)).catch(() => setMissing(true))
  }, [slug])

  if (missing) return (
    <div className="container-x py-24 text-center">
      <h1 className="section-title">Article not found</h1>
      <Link to="/blog" className="btn btn-primary mt-6">Back to journal</Link>
    </div>
  )
  if (!post) return <div className="container-x py-24 text-center text-ink/50">Loading…</div>

  return (
    <article className="container-x max-w-3xl py-12">
      <Link to="/blog" className="text-sm text-ink/50 hover:text-brand"><i className="fa-solid fa-arrow-left mr-2" />All articles</Link>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-tight">{post.title}</h1>
      <p className="mt-3 text-sm text-ink/50">{post.author} · {fmtDate(post.created_at)} · {post.read_minutes} min read</p>
      {post.image && <img src={post.image} alt={post.title} className="mt-8 aspect-[16/9] w-full rounded-3xl object-cover" />}
      <div className="mt-8 space-y-5 text-[17px] leading-8 text-ink/80">
        {post.content.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)}
      </div>
      <div className="mt-12 rounded-2xl bg-gold-light/50 p-6 text-center">
        <p className="font-display text-xl font-semibold">Ready to find your fabric?</p>
        <Link to="/shop" className="btn btn-primary mt-4">Shop the collection</Link>
      </div>
    </article>
  )
}
