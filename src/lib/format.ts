export const pct = (x: number, dp = 1) => (Number.isFinite(x) ? (x * 100).toFixed(dp) + '%' : '–')
export const pts = (x: number, dp = 1) => (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(dp) + ' pts'
export const inr = (v: number) =>
  v >= 1e7 ? '₹' + (v / 1e7).toFixed(2) + ' cr' : v >= 1e5 ? '₹' + (v / 1e5).toFixed(1) + ' L' : '₹' + Math.round(v).toLocaleString('en-IN')
export const int = (v: number) => Math.round(v).toLocaleString('en-IN')
export const fd = (t: number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
export const fdShort = (t: number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const monthLabel = (m: string) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en', { month: 'short', timeZone: 'UTC' })
export const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,'
}
