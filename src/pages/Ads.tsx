import { useMemo, useState } from 'react'
import type { LabelProps } from 'recharts'
import { CartesianGrid, Cell, LabelList, ReferenceArea, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { AlertTriangle, CheckCircle2, Coins, Crosshair, Link2, Megaphone, ScanEye, TrendingDown } from 'lucide-react'
import { motion } from 'motion/react'
import type { Costs, Filters, Store } from '../data/store'
import { inr, pct } from '../lib/format'
import { Badge, C, Card, CountUp, PageTitle } from '../components/ui'

const toneOf = (t: string) => (t === 'bad' ? 'coral' : t === 'warn' ? 'amber' : t === 'good' ? 'lime' : '') as '' | 'coral' | 'amber' | 'lime'

const CLAIMS = [
  { s: 'bad', t: 'Laptop fit', truth: '15.6"', seen: '"Fits up to 16-inch"', q: 'Farhan 10:31' },
  { s: 'warn', t: 'Size in use', truth: '28L, slimmer', seen: 'Petite creator, wide lens', q: 'Pooja 10:50' },
  { s: 'warn', t: 'Dusty Rose / Sage', truth: 'Studio-accurate', seen: 'Sunset-graded reel', q: 'Pooja 11:06' },
  { s: 'bad', t: 'Myntra listing', truth: 'Commuter 28L v2', seen: 'v1 photos, "30L"', q: 'Pooja 12:41' },
  { s: 'warn', t: 'Website size info', truth: 'Dimensions', seen: 'Hidden in Specs tab', q: 'Sneha 13:11' },
  { s: 'good', t: 'Amazon listing', truth: 'v2 photos', seen: 'Person-with-bag image', q: 'Sneha 13:11' },
]

export default function Ads({ store, f, costs }: { store: Store; f: Filters; costs: Costs }) {
  const rows = useMemo(() => store.creatives(f, costs), [store, f, costs])
  const cov = useMemo(() => store.coverage(f), [store, f])
  const [sortNet, setSortNet] = useState(false)
  const sorted = [...rows].sort((a, b) => (sortNet ? b.net - a.net : b.roas - a.roas))
  const spend = rows.reduce((x, a) => x + a.spend, 0)
  const meta = spend ? rows.reduce((x, a) => x + a.roas * a.spend, 0) / spend : 0
  const net = spend ? rows.reduce((x, a) => x + a.net * a.spend, 0) / spend : 0
  const off = f.channel === 'Amazon' || f.channel === 'Myntra'
  const maxX = 6
  const covColors = [C.purple, '#a993fa', '#b4bac2', '#d3d7dc', '#e9ebee']

  if (off) return <><PageTitle title="Which ads pay after returns" /><Card><div className="empty">Meta ads drive website orders. Choose All channels or Website.</div></Card></>

  return (
    <>
      <PageTitle title="Which ads pay after returns" sub="Meta's ROAS next to the same ad after its returns and return costs." />
      <div className="grid g4">
        <Card icon={<Coins size={14} />} title="Meta spend"><div className="big"><span className="v num"><CountUp value={spend} format={inr} /></span></div><div className="sub">{f.period} days, prorated</div></Card>
        <Card icon={<Megaphone size={14} />} title="Meta-reported ROAS" delay={0.05}><div className="big"><span className="v num"><CountUp value={meta} format={v => v.toFixed(2) + 'x'} /></span><Badge>Call: 3.2x</Badge></div><div className="sub">Counts every purchase as a win</div></Card>
        <Card icon={<TrendingDown size={14} />} title="ROAS after returns" delay={0.1}><div className="big"><span className="v num"><CountUp value={net} format={v => v.toFixed(2) + 'x'} /></span><Badge tone="coral">{pct(net / meta - 1, 0)}</Badge></div><div className="sub">Refunds and return costs removed</div></Card>
        <Card icon={<Link2 size={14} />} title="Orders tied to an ad" delay={0.15}><div className="big"><span className="v num"><CountUp value={cov[0].v + cov[1].v} format={v => pct(v, 0)} /></span><Badge tone="amber">coverage</Badge></div><div className="sub">Rest is shown, never guessed</div></Card>
      </div>

      <div className="grid g21 mt">
        <Card title="Meta ROAS → after returns" aside={<button className="btn" onClick={() => setSortNet(s => !s)}>{sortNet ? 'Sorted: after returns' : 'Sorted: Meta ROAS'}</button>}>
          <div style={{ display: 'grid', gap: 14 }}>
            {sorted.map((a, i) => (
              <div key={a.cr.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,9.5em) minmax(0,1fr) auto', gap: 12, alignItems: 'center' }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{a.cr.short}<div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 400 }}>{pct(a.rr, 0)} returned</div></div>
                <div style={{ position: 'relative', height: 26 }} title={`${a.cr.name}: ${a.roas.toFixed(1)}x → ${a.net.toFixed(1)}x`}>
                  <div style={{ position: 'absolute', left: 0, right: 0, top: 12, height: 2, background: '#f0f1f3' }} />
                  {[1, 2, 3, 4, 5].map(t => <div key={t} style={{ position: 'absolute', left: `${(t / maxX) * 100}%`, top: 6, height: 14, width: 1, background: '#eceef1' }} />)}
                  <motion.div initial={{ left: `${(a.roas / maxX) * 100}%`, width: 0 }} animate={{ left: `${(a.net / maxX) * 100}%`, width: `${((a.roas - a.net) / maxX) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05 }}
                    style={{ position: 'absolute', top: 10, height: 6, borderRadius: 3, background: a.flag[0] === 'bad' ? '#f3b9ad' : '#d9e8b5' }} />
                  <div style={{ position: 'absolute', left: `calc(${(a.roas / maxX) * 100}% - 7px)`, top: 6, width: 14, height: 14, borderRadius: '50%', background: C.grey, border: '2px solid #fff', boxShadow: '0 0 0 1px #d4d8dd' }} />
                  <motion.div initial={{ left: `calc(${(a.roas / maxX) * 100}% - 7px)` }} animate={{ left: `calc(${(a.net / maxX) * 100}% - 7px)` }} transition={{ duration: 0.8, delay: i * 0.05 }}
                    style={{ position: 'absolute', top: 6, width: 14, height: 14, borderRadius: '50%', background: a.flag[0] === 'bad' ? C.coral : C.lime, border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,.08)' }} />
                </div>
                <div className="num" style={{ fontSize: 13, whiteSpace: 'nowrap' }}><span style={{ color: 'var(--muted)' }}>{a.roas.toFixed(1)}x →</span> <b>{a.net.toFixed(1)}x</b></div>
              </div>
            ))}
          </div>
          <div className="legend" style={{ marginTop: 16 }}><span><i style={{ background: C.grey, borderRadius: 5 }} />Meta ROAS</span><span><i style={{ background: C.lime, borderRadius: 5 }} />After returns</span><span><i style={{ background: C.coral, borderRadius: 5 }} />Claim breaks spec</span><span>Scale 0-6x</span></div>
        </Card>

        <Card icon={<Link2 size={14} />} title="How orders are attributed" aside="Website" delay={0.05}>
          <div style={{ display: 'flex', height: 18, borderRadius: 9, overflow: 'hidden', gap: 2 }}>
            {cov.map((c, i) => <motion.div key={c.k} initial={{ width: 0 }} animate={{ width: `${c.v * 100}%` }} transition={{ duration: 0.7, delay: i * 0.05 }} style={{ background: covColors[i] }} title={`${c.k}: ${pct(c.v, 0)}`} />)}
          </div>
          <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
            {cov.map((c, i) => (
              <div key={c.k} className="row" style={{ fontSize: 13 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: covColors[i], border: i > 2 ? '1px solid #d4d8dd' : 0 }} />{c.k}<span className="spacer" /><b className="num">{pct(c.v, 0)}</b></div>
            ))}
          </div>
          <div className="inset" style={{ marginTop: 14, fontSize: 12.5, color: 'var(--muted)' }}>Only UTM and creator-code matches feed ad results.</div>
        </Card>
      </div>

      <div className="grid g2 mt">
        <Card icon={<Crosshair size={14} />} title="The trap: high ROAS, high returns" aside="Bubble = spend">
          <div className="chart-lg">
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 16, right: 18, left: -10, bottom: 8 }}>
                <CartesianGrid stroke="#eef0f2" />
                <ReferenceArea x1={0.3} x2={0.5} y1={3.5} y2={5.5} fill={C.coral} fillOpacity={0.06} label={{ value: 'The trap', position: 'insideBottomRight', fontSize: 11, fill: '#b2412c' }} />
                <XAxis type="number" dataKey="x" name="Return rate" domain={[0, 0.5]} tickFormatter={v => Math.round(v * 100) + '%'} tick={{ fontSize: 11, fill: '#a7adb5' }} tickLine={false} axisLine={false} label={{ value: 'Return rate', position: 'insideBottom', offset: -4, fontSize: 11, fill: '#7a818b' }} />
                <YAxis type="number" dataKey="y" name="Meta ROAS" domain={[1.5, 5.5]} tickFormatter={v => v + 'x'} tick={{ fontSize: 11, fill: '#a7adb5' }} tickLine={false} axisLine={false} />
                <ZAxis type="number" dataKey="z" range={[120, 1100]} />
                <Tooltip cursor={false} content={({ active, payload }) => active && payload?.length ? (() => { const p = payload[0].payload as { n: string; x: number; y: number; z: number }; return <div className="tip"><div className="tip-t">{p.n}</div><div className="tip-r"><span>Return rate</span><b>{pct(p.x, 0)}</b></div><div className="tip-r"><span>Meta ROAS</span><b>{p.y.toFixed(1)}x</b></div><div className="tip-r"><span>Spend</span><b>{inr(p.z)}</b></div></div> })() : null} />
                <Scatter isAnimationActive={false} data={rows.map(a => ({ n: a.cr.short, x: a.rr, y: a.roas, z: a.spend, t: a.flag[0] }))}>
                  {rows.map(a => <Cell key={a.cr.id} fill={a.flag[0] === 'bad' ? C.coral : a.flag[0] === 'warn' ? C.purple : C.lime} fillOpacity={0.85} stroke="#fff" strokeWidth={2} />)}
                  {/* Recharts sizes a default label to the bubble's own width (~20px), so a
                      two-word name wraps into stacked lines that collide with the bubble and its
                      neighbours. Draw it as one unconstrained line instead. */}
                  <LabelList dataKey="n" content={(p: LabelProps) => {
                    const x = Number(p.x), y = Number(p.y), w = Number(p.width ?? 0)
                    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
                    return <text className="bub-label" x={x + (Number.isFinite(w) ? w : 0) / 2} y={y - 7} textAnchor="middle">{String(p.value ?? '')}</text>
                  }} />
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="legend"><span><i style={{ background: C.coral }} />Claim breaks spec</span><span><i style={{ background: C.purple }} />Needs a check</span><span><i style={{ background: C.lime }} />Matches product / no issue</span></div>
        </Card>

        <Card icon={<ScanEye size={14} />} title="Claim check: promise vs product" aside="From the call" delay={0.05}>
          <div className="grid" style={{ gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
            {CLAIMS.map(c => (
              <div className="claim" key={c.t}>
                <span className="ic" style={{ background: c.s === 'bad' ? '#fcebe7' : c.s === 'warn' ? '#fbf2df' : '#eef5dc', color: c.s === 'bad' ? C.coral : c.s === 'warn' ? C.amber : '#4f6b14' }}>{c.s === 'good' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}</span>
                <div><b>{c.t}</b>
                  <div className="vs"><Badge tone="lime">{c.truth}</Badge><span style={{ color: 'var(--faint)' }}>vs</span><Badge tone={toneOf(c.s)}>{c.seen}</Badge></div>
                  <p>{c.q}</p></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt" title={<span style={{ fontSize: 19, color: 'var(--ink)', fontWeight: 600, letterSpacing: '-0.02em' }}>Creative scorecard</span>} aside="Matched orders only">
        <div className="tbl-wrap">
          <table className="tbl stack">
            <thead><tr><th>Creative</th><th className="n">Spend</th><th className="n">Meta ROAS</th><th className="n">Matched</th><th className="n">Returned</th><th className="n">After returns</th><th>Top reason</th><th>Check</th><th>Decision</th></tr></thead>
            <tbody>
              {sorted.map(a => (
                <tr key={a.cr.id}>
                  <td data-l="Creative" className="full"><b>{a.cr.short}</b> <span style={{ color: 'var(--muted)' }}>· {a.cr.format}</span></td>
                  <td data-l="Spend" className="n">{inr(a.spend)}</td>
                  <td data-l="Meta ROAS" className="n">{a.roas.toFixed(1)}x</td>
                  <td data-l="Matched" className="n">{a.matched.toLocaleString('en-IN')}</td>
                  <td data-l="Returned" className="n">{pct(a.rr, 0)}</td>
                  <td data-l="After returns" className="n"><b style={{ color: a.net < a.roas * 0.7 ? C.coral : 'inherit' }}>{a.net.toFixed(1)}x</b></td>
                  <td data-l="Top reason">{a.top}</td>
                  <td data-l="Check"><Badge tone={toneOf(a.flag[0])}>{a.flag[1]}</Badge></td>
                  <td data-l="Decision"><b>{a.decision}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
