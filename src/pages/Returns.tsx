import { useMemo } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts'
import { MessageSquareQuote, PackageCheck, RotateCcw, ScanSearch, Users } from 'lucide-react'
import type { Filters, Store } from '../data/store'
import { PRODUCTS } from '../data/generate'
import { int, monthLabel, pct } from '../lib/format'
import { Badge, C, Card, ChartTip, CountUp, HBars, PageTitle } from '../components/ui'

function Spark({ data, color }: { data: { m: string; v: number | null }[]; color: string }) {
  return (
    <div style={{ height: 46, marginTop: 10 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs><linearGradient id={'g' + color.slice(1)} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.3} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient></defs>
          <Tooltip content={<ChartTip fmt={v => pct(v)} />} />
          <Area dataKey="v" name="Return rate" stroke={color} strokeWidth={2} fill={`url(#g${color.slice(1)})`} type="monotone" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Returns({ store, f, openOrder }: { store: Store; f: Filters; openOrder: (id: string) => void }) {
  const r = useMemo(() => store.reasons(f), [store, f])
  const L = useMemo(() => store.scoped(f), [store, f])
  const rate = useMemo(() => store.rate(L), [store, L])
  const seg = useMemo(() => store.segments(f), [store, f])
  const skus = useMemo(() => store.skus(f), [store, f])
  const spark = useMemo(() => {
    const s = store.monthly(o => f.product === 'All' || o.items[0].sku === f.product, f.channel)
    return store.D.months.map((m, i) => ({ m: monthLabel(m), v: s[i] }))
  }, [store, f])
  const tix = useMemo(() => {
    const ids = new Set(L.map(o => o.id))
    return store.D.returns.filter(x => ids.has(x.order) && x.ticket).sort((a, b) => b.initiated - a.initiated).map(x => store.tById.get(x.ticket!)!).filter((t, i, arr) => arr.findIndex(u => u.text === t.text) === i).slice(0, 6)
  }, [store, L])
  const maxRate = Math.max(...skus.map(s => s.rate), 0.01)

  return (
    <>
      <PageTitle title="Why customers return" sub="Dropdown vs what they actually wrote, by bag, colour and customer." />
      <div className="grid g4">
        <Card icon={<RotateCcw size={14} />} title="All returns" aside="incl. last 21 days">
          <div className="big"><span className="v num"><CountUp value={r.total} format={int} /></span></div>
          <Spark data={spark} color={C.purple} />
        </Card>
        <Card icon={<ScanSearch size={14} />} title="Return rate" aside="Mature orders" delay={0.05}>
          <div className="big"><span className="v num"><CountUp value={rate.rate} format={v => pct(v)} /></span><Badge tone="coral">vs 12%</Badge></div>
          <div className="sub">{int(rate.ret)} of {int(rate.del)} delivered</div>
        </Card>
        <Card icon={<MessageSquareQuote size={14} />} title="Real reason known" delay={0.1}>
          <div className="big"><span className="v num"><CountUp value={r.withTicket / (r.total || 1)} format={v => pct(v, 0)} /></span>{r.dropdown.length > 0 && <Badge tone="amber">{pct(r.vague, 0)} vague</Badge>}</div>
          <div className="sub">Only where a ticket exists</div>
        </Card>
        <Card icon={<PackageCheck size={14} />} title="Came back unused" aside="Grade A" delay={0.15}>
          <div className="big"><span className="v num"><CountUp value={r.gradeA} format={v => pct(v, 0)} /></span><Badge tone="lime">not defects</Badge></div>
          <div className="sub">Call: 75-80% for Commuter</div>
        </Card>
      </div>

      <div className="grid g2 mt">
        <Card title="What the dropdown says" aside="Website">
          {r.dropdown.length ? <HBars rows={r.dropdown.map(d => ({ k: d.k, v: d.p }))} color={C.grey} fmt={v => pct(v, 0)} /> : <div className="empty">Marketplaces use their own codes.</div>}
        </Card>
        <Card title="What customers actually wrote" aside={`${int(r.withTicket)} tickets`} delay={0.05}>
          <HBars rows={r.classified.map(d => ({ k: d.k, v: d.p }))} color={C.purple} fmt={v => pct(v, 0)} />
        </Card>
      </div>

      <div className="grid g12 mt">
        <Card icon={<Users size={14} />} title="Who returns more">
          <div style={{ display: 'grid', gap: 16 }}>
            {seg.map(s => {
              const m = Math.max(s.va, s.vb, 0.01)
              return (
                <div key={s.k}>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>{s.k}</div>
                  <HBars rows={[{ k: s.a, v: s.va, color: C.purple }, { k: s.b, v: s.vb, color: C.grey }]} fmt={v => pct(v, 0)} max={m} />
                </div>
              )
            })}
          </div>
        </Card>
        <Card title="By bag and colour" aside="Tap a row" delay={0.05}>
          <div className="tbl-wrap">
            <table className="tbl stack">
              <thead><tr><th>Bag</th><th className="n">Delivered</th><th className="n">Return rate</th><th>Top reason</th><th className="n">Unused</th></tr></thead>
              <tbody>
                {skus.map(s => {
                  const ex = store.D.returns.find(x => x.sku === s.sku && (!s.colour || x.colour === s.colour) && x.ticket && store.tById.get(x.ticket)?.order)
                  return (
                    <tr key={s.sku + (s.colour ?? '')} className="click" onClick={() => ex && openOrder(ex.order)}>
                      <td data-l="Bag" className="full"><b>{PRODUCTS[s.sku].name}</b>{s.colour ? ' · ' + s.colour : ''}</td>
                      <td data-l="Delivered" className="n">{int(s.del)}</td>
                      <td data-l="Return rate" className="n"><div className="inline-bar"><span className="num">{pct(s.rate)}</span><div className="t"><b style={{ width: `${(s.rate / maxRate) * 100}%`, background: s.rate > 0.25 ? C.coral : s.rate > 0.12 ? C.purple : C.lime }} /></div></div></td>
                      <td data-l="Top reason"><Badge tone="amber">{s.top}</Badge></td>
                      <td data-l="Unused" className="n">{pct(s.gradeA, 0)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card className="mt" icon={<MessageSquareQuote size={14} />} title="Customer voice" aside="Latest tickets">
        <div className="grid g3" style={{ gap: 12 }}>
          {tix.map(t => (
            <button key={t.id} className="inset" style={{ textAlign: 'left', border: 0, display: 'grid', gap: 8 }} onClick={() => t.order && openOrder(t.order)} disabled={!t.order}>
              <span style={{ fontSize: 15, fontWeight: 500, letterSpacing: '-0.01em', color: 'var(--ink)' }}>“{t.text}”</span>
              <span className="row"><Badge tone={t.cls === 'Needs review' ? '' : 'purple'}>{t.cls}</Badge><Badge>{t.conf}</Badge><span className="spacer" />{t.order ? <span className="link">{t.order}</span> : <Badge tone="amber">No order ID</Badge>}</span>
            </button>
          ))}
        </div>
      </Card>
    </>
  )
}
