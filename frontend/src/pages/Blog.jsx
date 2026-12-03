import { useEffect, useState } from 'react'
import api from '../api'
import { BlogCard } from '../components/HomeExtras.jsx'

export default function Blog() {
  const [posts, setPosts] = useState(null)
  useEffect(() => { api.get('/blog/').then((r) => setPosts(r.data)).catch(() => setPosts([])) }, [])
  return (
    <div className="container-x py-12">
      <p className="eyebrow">Journal</p>
      <h1 className="section-title mt-2">Stories from the loom</h1>
      <p className="mt-3 max-w-xl text-ink/60">Fabric guides, care tips and the craft behind handloom.</p>
      {posts === null ? <p className="mt-10 text-ink/50">Loading…</p> : posts.length === 0 ? (
        <p className="mt-10 text-ink/50">No articles yet.</p>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <BlogCard key={p.id} post={p} />)}</div>
      )}
    </div>
  )
}
