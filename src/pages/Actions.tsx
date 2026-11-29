import { useState, useMemo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Plus, X } from 'lucide-react'
import type { Store } from '../data/store'
import { pct } from '../lib/format'
import { Badge, C, PageTitle } from '../components/ui'
import { Overlay } from '../components/Overlays'

export type Status = 'Proposed' | 'In progress' | 'Done'
export interface Action { id: string; t: string; owner: string; metric: string; base: number | null; target: number | null; unit: '%' | 'x'; p: 'High' | 'Medium' | 'Low'; s: Status; since?: string }

export function seedActions(store: Store): Action[] {
  const b = (pred: Parameters<Store['baseline']>[0]) => store.baseline(pred)
  const tickets = useMemo(() => store.D.returns.filter(r => r.initiated > store.TODAY - 90 * 864e5), [store])
  return [
    { id: 'a1', t: 'Overlay → "Fits up to 15.6 inches"', owner: 'Sneha', metric: '16" carousel return rate', base: b(o => o.creative === 'C2'), target: b(o => o.creative === 'C4'), unit: '%', p: 'High', s: 'Proposed' },
    { id: 'a2', t: 'Fix Myntra listing: v2 photos, 28L', owner: 'Marketplace', metric: 'Myntra Commuter returns', base: b(o => o.channel === 'Myntra' && o.items[0].sku === 'COM'), target: b(o => o.channel === 'Amazon' && o.items[0].sku === 'COM') + 0.05, unit: '%', p: 'High', s: 'Proposed' },
    { id: 'a3', t: 'Reshoot Riya UGC with 15.6" laptop, A/B', owner: 'Sneha', metric: 'Riya UGC return rate', base: b(o => o.creative === 'C1'), target: b(o => o.creative === 'C1') * 0.67, unit: '%', p: 'High', s: 'Proposed' },
    { id: 'a4', t: 'Structured return reasons + order ID in Freshdesk', owner: 'Pooja', metric: 'Returns with a real reason', base: tickets.filter(r => r.ticket).length / tickets.length, target: 0.9, unit: '%', p: 'High', s: 'In progress', since: '26 Nov' },
    { id: 'a5', t: 'Daylight shot in every Sage / Rose ad', owner: 'Product', metric: 'Sage + Rose website returns', base: b(o => o.channel === 'Website' && o.items[0].sku === 'COM' && o.items[0].colour !== 'Black'), target: b(o => o.channel === 'Website' && o.items[0].sku === 'COM' && o.items[0].colour === 'Black') + 0.03, unit: '%', p: 'Medium', s: 'Proposed' },
    { id: 'a6', t: 'Send refunds to Meta via CAPI', owner: 'Growth + Eng', metric: 'Refunds visible to Meta', base: 0, target: 1, unit: '%', p: 'Medium', s: 'Proposed' },
    { id: 'a7', t: 'Pre-delivery laptop-fit video on WhatsApp', owner: 'Pooja', metric: 'Commuter website returns', base: b(o => o.channel === 'Website' && o.items[0].sku === 'COM'), target: b(o => o.channel === 'Website' && o.items[0].sku === 'COM') - 0.05, unit: '%', p: 'Medium', s: 'Proposed' },
    { id: 'a8', t: 'Report RTO separately from returns', owner: 'Farhan', metric: 'Dashboards split', base: 1, target: 1, unit: '%', p: 'Low', s: 'Done' },
    { id: 'a9', t: 'Fee on second-colour returns (test)', owner: 'Aditya', metric: 'Two-colour order returns', base: b(o => o.bracket), target: b(o => o.bracket) - 0.15, unit: '%', p: 'Low', s: 'Proposed' },
  ]
}

const COLS: Status[] = ['Proposed', 'In progress', 'Done']
const ini = (s: string) => s.split(/\s|\+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase()

export default function Actions({ actions, setActions }: { actions: Action[]; setActions: (a: Action[]) => void }) {
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ t: '', owner: '', metric: '', p: 'Medium' as Action['p'] })
  const move = (id: string, dir: 1 | -1) => setActions(actions.map(a => { if (a.id !== id) return a; const s = COLS[Math.max(0, Math.min(2, COLS.indexOf(a.s) + dir))]; return { ...a, s, since: s === 'Proposed' ? undefined : a.since ?? '26 Nov' } }))
  const counts = { high: actions.filter(a => a.p === 'High' && a.s !== 'Done').length }

  return (
    <>
      <PageTitle title="Actions" sub="Every finding has an owner, a baseline from the data and a target.">
        <div className="row"><Badge tone="coral">{counts.high} high priority open</Badge><button className="btn dark" onClick={() => setAdding(true)}><Plus size={15} />Add action</button></div>
      </PageTitle>
      <div className="board">
        {COLS.map(col => {
          const list = actions.filter(a => a.s === col)
          return (
            <div className="col" key={col}>
              <div className="col-h"><span>{col}</span><Badge>{list.length}</Badge></div>
              <AnimatePresence>
                {list.map(a => {
                  const max = Math.max(a.base ?? 0, a.target ?? 0, 0.01) * 1.15
                  return (
                    <motion.div layout key={a.id} className="ticket" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.2 }}>
                      <div className="row" style={{ marginBottom: 6 }}><Badge tone={a.p === 'High' ? 'coral' : a.p === 'Medium' ? 'amber' : ''}>{a.p}</Badge>{a.since && a.s !== 'Proposed' && <Badge tone="lime">since {a.since}</Badge>}</div>
                      <h4>{a.t}</h4>
                      {a.base != null && a.target != null && (
                        <div className="gauge" title={`Baseline ${pct(a.base, 0)} → target ${pct(a.target, 0)}`}>
                          <span className="num">{pct(a.base, 0)}</span>
                          <div className="t"><b style={{ width: `${(a.base / max) * 100}%`, background: a.base > a.target ? C.coral : C.lime }} /><i style={{ left: `${(a.target / max) * 100}%` }} /></div>
                          <span className="num">→ {pct(a.target, 0)}</span>
                        </div>
                      )}
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>{a.metric}</div>
                      <div className="meta">
                        <span className="row"><span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--green-deep)', color: 'var(--lime-2)', display: 'grid', placeItems: 'center', fontSize: 10.5, fontWeight: 700 }}>{ini(a.owner)}</span>{a.owner}</span>
                        <span className="row" style={{ gap: 4 }}>
                          <button className="btn" style={{ padding: 6, minHeight: 30 }} disabled={col === 'Proposed'} onClick={() => move(a.id, -1)} aria-label="Move back"><ArrowLeft size={14} /></button>
                          <button className="btn" style={{ padding: 6, minHeight: 30 }} disabled={col === 'Done'} onClick={() => move(a.id, 1)} aria-label="Move forward"><ArrowRight size={14} /></button>
                        </span>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
      <div className="legend" style={{ marginTop: 14 }}><span>Bar = baseline (last 90 days) · tick = target</span><span>Done only counts once the metric moves vs a control group</span></div>

      <Overlay open={adding} onClose={() => setAdding(false)} kind="modal">
        <form onSubmit={e => { e.preventDefault(); if (!form.t.trim()) return; setActions([{ id: 'u' + Date.now(), t: form.t.trim(), owner: form.owner.trim() || 'Unassigned', metric: form.metric.trim() || 'Define with owner', base: null, target: null, unit: '%', p: form.p, s: 'Proposed' }, ...actions]); setForm({ t: '', owner: '', metric: '', p: 'Medium' }); setAdding(false) }}>
          <div className="row"><h3>New action</h3><span className="spacer" /><button type="button" className="btn" onClick={() => setAdding(false)} aria-label="Close"><X size={15} /></button></div>
          <label className="field">Action<input required value={form.t} onChange={e => setForm({ ...form, t: e.target.value })} placeholder="Add size image to website" /></label>
          <label className="field">Owner<input value={form.owner} onChange={e => setForm({ ...form, owner: e.target.value })} placeholder="Pooja" /></label>
          <label className="field">Metric to watch<input value={form.metric} onChange={e => setForm({ ...form, metric: e.target.value })} placeholder="Website Commuter return rate" /></label>
          <label className="field">Priority<select value={form.p} onChange={e => setForm({ ...form, p: e.target.value as Action['p'] })}><option>High</option><option>Medium</option><option>Low</option></select></label>
          <div className="row" style={{ marginTop: 16 }}><span className="spacer" /><button className="btn dark" type="submit">Add action</button></div>
        </form>
      </Overlay>
    </>
  )
}
