import { Link } from 'react-router-dom'
import { useSite } from '../context.jsx'

const STEPS = [
  ['fa-seedling', 'Yarn selection', 'Cotton, silk or linen yarn is chosen and checked for strength and evenness.'],
  ['fa-ruler-vertical', 'Warping & sizing', 'Warp threads are measured, aligned and strengthened so they can take the tension of the loom.'],
  ['fa-hand', 'Weaving by hand', 'The weaver passes the weft through the warp, row by row, building the fabric and its pattern.'],
  ['fa-clipboard-check', 'Finishing & quality check', 'Each piece is inspected for weaving faults, colour and finish before it reaches you.'],
]

const GUIDE = [
  ['Warp', 'The threads that run along the length of the fabric.'],
  ['Weft', 'The threads that run across the width, woven through the warp.'],
  ['Plain weave', 'The simplest weave: weft goes over one warp thread and under the next.'],
  ['GSM', 'Grams per square metre. A higher GSM means a thicker, heavier fabric.'],
]

export default function About() {
  const site = useSite()
  return (
    <>
      <section className="bg-brand py-20 text-center text-white">
        <div className="container-x">
          <p className="eyebrow !text-gold-light">About us</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">{site.store_name || 'Handloom Crafts'}</h1>
          <p className="mx-auto mt-4 max-w-xl text-white/80">{site.tagline}</p>
        </div>
      </section>

      <section className="container-x mt-16 grid items-center gap-10 md:grid-cols-2">
        <div>
          <p className="eyebrow">Our story</p>
          <h2 className="section-title mt-2">Woven with tradition</h2>
          <p className="mt-5 leading-relaxed text-ink/70">{site.about_text}</p>
          <Link to="/shop" className="btn btn-primary mt-6">Explore the collection</Link>
        </div>
        <div className="rounded-3xl bg-gold-light/50 p-8">
          <h3 className="font-display text-xl font-semibold">A quick fabric guide</h3>
          <dl className="mt-5 space-y-4">
            {GUIDE.map(([k, v]) => (
              <div key={k} className="border-b border-ink/10 pb-3">
                <dt className="font-semibold text-brand">{k}</dt><dd className="mt-1 text-sm text-ink/70">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-x mt-20">
        <div className="text-center"><p className="eyebrow">The craft</p><h2 className="section-title mt-2">From yarn to fabric</h2></div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([icon, t, d], i) => (
            <div key={t} className="relative rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gold/20">
              <span className="absolute right-5 top-4 font-display text-4xl text-gold/25">{i + 1}</span>
              <span className="grid h-12 w-12 place-items-center rounded-full bg-gold-light text-brand"><i className={`fa-solid ${icon}`} /></span>
              <h3 className="mt-4 font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-ink/65">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-20 grid gap-6 md:grid-cols-3">
        {[
          ['fa-hand-holding-heart', 'Authentic', 'Hand-woven textiles with honest descriptions of fabric and weave.'],
          ['fa-magnifying-glass', 'Transparent', 'GSM, fabric type and care instructions on every product page.'],
          ['fa-lock', 'Secure', 'Verified payments and clear order tracking from checkout to delivery.'],
        ].map(([icon, t, d]) => (
          <div key={t} className="rounded-2xl bg-white p-7 text-center shadow-sm ring-1 ring-ink/5">
            <i className={`fa-solid ${icon} text-3xl text-brand`} />
            <h3 className="mt-4 font-display text-xl font-semibold">{t}</h3>
            <p className="mt-2 text-sm text-ink/65">{d}</p>
          </div>
        ))}
      </section>

      <section className="container-x mt-20 rounded-3xl bg-ink px-6 py-14 text-center text-white">
        <h2 className="font-display text-3xl font-semibold">Questions? We are happy to help.</h2>
        <Link to="/contact" className="btn btn-gold mt-6">Contact us</Link>
      </section>
    </>
  )
}
