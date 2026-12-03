export const money = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

export const discountPct = (p) => {
  const price = Number(p.price)
  const final = Number(p.final_price)
  return p.discount_price && price > final ? Math.round((1 - final / price) * 100) : 0
}
