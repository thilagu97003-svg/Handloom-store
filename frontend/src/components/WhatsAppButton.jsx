import { useSite } from '../context.jsx'

export default function WhatsAppButton() {
  const { whatsapp, store_name } = useSite()
  if (!whatsapp) return null
  const text = encodeURIComponent(`Hi ${store_name || ''}, I have a question about your products.`)
  return (
    <a href={`https://wa.me/${whatsapp}?text=${text}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
      className="fixed bottom-5 left-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-3xl text-white shadow-xl transition hover:scale-110">
      <i className="fa-brands fa-whatsapp" />
    </a>
  )
}
