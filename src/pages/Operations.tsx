import { useMemo } from 'react'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { motion } from 'motion/react'
import { Boxes, Clock, IndianRupee, PackageOpen, SlidersHorizontal, Timer, Truck, Warehouse } from 'lucide-react'
import type { Costs, Filters, Store } from '../data/store'
import { PRODUCTS } from '../data/generate'
import { inr, int, pct } from '../lib/format'
import { Badge, C, Card, ChartTip, CountUp, PageTitle } from '../components/ui'

export default function Operations({ store, f, costs, setCosts, openOrder }: { store: Store; f: Filters; costs: Costs; setCosts: (c: Costs) => void; openOrder: (id: string) => void }) {
  const p = useMemo(() => store.pipeline(f, costs), [store, f, costs])
  const unit = p.unit.pickup + p.unit.qc + p.unit.fwd + p.unit.sec
  const parts = [
    { k: 'Reverse pickup', v: p.unit.pickup, c: C.purple, src: 'Call: ₹140-180' },
    { k: 'Lost forward shipping', v: p.unit.fwd, c: C.lime, src: 'Assumption' },
    { k: 'QC + repack', v: p.unit.qc, c: C.greyD, src: 'Assumption' },
    { k: 'Seconds-sale loss', v: p.unit.sec, c: C.coral, src: `${pct(p.unit.cShare, 0)} graded C` },
  ]
  const stageIc = [<Truck size={16} key="a" />, <Truck size={16} key="b" />, <Warehouse size={16} key="c" />, <PackageOpen size={16} key="d" />]
  const maxStage = Math.max(...p.stages.map(s => s.v), 1)
  const grades = [{ k: 'A · unused', v: p.grades[0].v, c: C.lime }, { k: 'B · repack', v: p.grades[1].v, c: C.purple }, { k: 'C · seconds', v: p.grades[2].v, c: C.coral }]
  const gTot = grades.reduce((x, g) => x + g.v, 0) || 1

  return (
    <>
      <PageTitle title="Returns in the warehouse" sub="Where returned stock sits today and what each return costs." />
      <div className="grid g4">
        <Card icon={<Boxes size={14} />} title="In the pipeline"><div className="big"><span className="v num"><CountUp value={p.open} format={int} /></span><Badge>units</Badge></div><div className="sub">Not sellable yet</div></Card>
        <Card icon={<Warehouse size={14} />} title="Commuter locked" delay={0.05}><div className="big"><span className="v num"><CountUp value={p.commuter} format={int} /></span><Badge tone="coral">stock-out risk</Badge></div><div className="sub">Call: 300 stuck during a stock-out</div></Card>
        <Card icon={<Timer size={14} />} title="Request → QC" delay={0.1}><div className="big"><span className="v num"><CountUp value={p.avgDays} format={v => v.toFixed(1)} /></span><Badge>days</Badge></div><div className="sub">8-10 of them in transit</div></Card>
        <Card icon={<IndianRupee size={14} />} title="Cost per return" delay={0.15}><div className="big"><span className="v num"><CountUp value={unit} format={v => '₹' + Math.round(v)} /></span><Badge tone="purple">+ refund</Badge></div><div className="sub">{inr(unit * p.returns)} in {f.period} days</div></Card>
      </div>

      <div className="grid g21 mt">
        <Card icon={<Truck size={14} />} title="Pipeline today" aside="As of 26 Nov">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 10, alignItems: 'end', height: 210 }}>
            {p.stages.map((s, i) => (
              <div key={s.k} style={{ display: 'grid', gap: 8, alignItems: 'end', height: '100%', gridTemplateRows: '1fr auto' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%' }}>
                  <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(24, (s.v / maxStage) * 100)}%` }} transition={{ duration: 0.8, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    style={{ width: '100%', borderRadius: 12, background: i === 1 ? 'linear-gradient(180deg,#9cc33f,#7fa82e)' : i === 2 ? C.purple : '#dfe2e6', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 10, color: i === 0 || i === 3 ? 'var(--ink)' : '#fff', fontWeight: 600 }}>
                    <span className="num" style={{ fontSize: 17 }}>{int(s.v)}</span>
                  </motion.div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', gap: 6, alignItems: 'center' }}>{stageIc[i]}{s.k}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card icon={<Clock size={14} />} title="Days open" aside="Open returns" delay={0.05}>
          <div className="chart">
            <ResponsiveContainer>
              <BarChart data={p.ageing} margin={{ top: 10, right: 0, left: -24, bottom: 0 }}>
                <XAxis dataKey="k" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#a7adb5' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#a7adb5' }} />
                <Tooltip content={<ChartTip fmt={v => int(v) + ' units'} labelFmt={l => l + ' days'} />} cursor={{ fill: '#f5f6f8' }} />
                <Bar dataKey="v" name="Units" radius={[6, 6, 0, 0]} maxBarSize={34}>
                  {p.ageing.map((a, i) => <Cell key={a.k} fill={i >= 3 ? C.coral : i === 2 ? C.purple : C.lime} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid g21 mt">
        <Card icon={<SlidersHorizontal size={14} />} title="What one return costs" aside="Drag to test">
          <div style={{ display: 'flex', height: 52, borderRadius: 12, overflow: 'hidden', gap: 3 }}>
            {parts.map(x => (
              <motion.div key={x.k} layout style={{ width: `${(x.v / unit) * 100}%`, background: x.c, display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 600, fontSize: 13 }} title={`${x.k}: ₹${Math.round(x.v)}`}>
                {x.v / unit > 0.12 ? '₹' + Math.round(x.v) : ''}
              </motion.div>
            ))}
          </div>
          <div className="grid g4" style={{ gap: 10, marginTop: 14 }}>
            {parts.map(x => <div key={x.k} className="inset" style={{ padding: 12 }}><div className="row" style={{ fontSize: 12, color: 'var(--muted)' }}><i style={{ width: 10, height: 10, borderRadius: 3, background: x.c }} />{x.k}</div><div className="num" style={{ fontSize: 20, fontWeight: 600, marginTop: 4 }}>₹{Math.round(x.v)}</div><div style={{ fontSize: 11.5, color: 'var(--faint)' }}>{x.src}</div></div>)}
          </div>
          <div className="grid g3" style={{ gap: 16, marginTop: 16 }}>
            <label className="slider">QC + repack <b>₹{costs.qc}</b><input type="range" min={0} max={150} value={costs.qc} onChange={e => setCosts({ ...costs, qc: +e.target.value })} /></label>
            <label className="slider">Forward shipping lost <b>₹{costs.fwd}</b><input type="range" min={0} max={200} value={costs.fwd} onChange={e => setCosts({ ...costs, fwd: +e.target.value })} /></label>
            <label className="slider">Seconds discount <b>{costs.sec}%</b><input type="range" min={0} max={80} value={costs.sec} onChange={e => setCosts({ ...costs, sec: +e.target.value })} /></label>
          </div>
        </Card>
        <Card icon={<PackageOpen size={14} />} title="QC outcome" aside={`${f.period} days`} delay={0.05}>
          <div style={{ position: 'relative', height: 180 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={grades} dataKey="v" nameKey="k" innerRadius="64%" outerRadius="92%" paddingAngle={2} stroke="none" cornerRadius={5} startAngle={90} endAngle={-270}>
                  {grades.map(g => <Cell key={g.k} fill={g.c} />)}
                </Pie>
                <Tooltip content={<ChartTip fmt={v => int(v) + ' units'} />} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', textAlign: 'center' }}><div><div className="num" style={{ fontSize: 26, fontWeight: 600 }}>{pct(grades[0].v / gTot, 0)}</div><div style={{ fontSize: 12, color: 'var(--muted)' }}>unused</div></div></div>
          </div>
          <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
            {grades.map(g => <div key={g.k} className="row" style={{ fontSize: 13 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: g.c }} />{g.k}<span className="spacer" /><b className="num">{pct(g.v / gTot, 0)}</b></div>)}
          </div>
        </Card>
      </div>

      <Card className="mt" title={<span style={{ fontSize: 19, color: 'var(--ink)', fontWeight: 600, letterSpacing: '-0.02em' }}>Oldest returns waiting</span>} aside="Tap to trace">
        <div className="tbl-wrap">
          <table className="tbl stack">
            <thead><tr><th>Return</th><th>Order</th><th>Bag</th><th>Stage</th><th className="n">Days open</th></tr></thead>
            <tbody>
              {p.queue.map(({ r, age }) => (
                <tr key={r.id} className="click" onClick={() => openOrder(r.order)}>
                  <td data-l="Return"><b>{r.id}</b></td><td data-l="Order">{r.order}</td>
                  <td data-l="Bag">{PRODUCTS[r.sku].name} · {r.colour}</td>
                  <td data-l="Stage"><Badge tone={r.stage === 'QC pending' ? 'purple' : r.stage === 'QC complete' ? 'lime' : ''}>{r.stage}</Badge></td>
                  <td data-l="Days open" className="n"><Badge tone={age > 15 ? 'coral' : ''}>{age}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
