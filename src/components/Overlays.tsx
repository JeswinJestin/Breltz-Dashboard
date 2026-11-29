import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Costs, Store } from '../data/store'
import { PRODUCTS, REASON_LABEL } from '../data/generate'
import { fd, inr } from '../lib/format'
import { Badge } from './ui'

export function Overlay({ open, onClose, children, kind }: { open: boolean; onClose: () => void; children: ReactNode; kind: 'drawer' | 'modal' }) {
  const ref = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const t = window.setTimeout(() => ref.current?.focus(), 30)
    return () => { window.removeEventListener('keydown', onKey); window.clearTimeout(t); prev?.focus?.() }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="overlay" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          {kind === 'drawer' ? (
            <motion.aside ref={el => { ref.current = el }} tabIndex={-1} className="drawer" role="dialog" aria-modal="true" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>{children}</motion.aside>
          ) : (
            <motion.div ref={el => { ref.current = el }} tabIndex={-1} className="modal" role="dialog" aria-modal="true" initial={{ opacity: 0, scale: 0.96, x: '-50%', y: '-46%' }} animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }} exit={{ opacity: 0, scale: 0.96, x: '-50%', y: '-46%' }} transition={{ duration: 0.22 }}>{children}</motion.div>
          )}
        </>
      )}
    </AnimatePresence>
  )
}

export function Journey({ store, id, costs, onClose }: { store: Store; id: string | null; costs: Costs; onClose: () => void }) {
  const o = id ? store.oById.get(id) : null
  const rs = o ? store.retBy.get(o.id) || [] : []
  const cr = o?.creative ? store.cById.get(o.creative) : null
  return (
    <Overlay open={!!id} onClose={onClose} kind="drawer">
      {o ? (
        <>
          <div className="drawer-h">
            <div><div style={{ fontSize: 12.5, opacity: 0.7 }}>Order journey</div><h3>{o.id}</h3></div>
            <button className="close" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>
          <div className="drawer-b">
            <div className="tl">
              <div className="tl-step">
                <h5>Source {o.match ? <Badge tone="lime">{o.match.method} · {o.match.conf}</Badge> : <Badge>{o.channel === 'Website' ? 'Not tied to an ad' : 'Marketplace'}</Badge>}</h5>
                <p>{o.channel === 'Website' ? (o.match && cr ? `Meta · ${cr.short}` : o.utm ? `${o.utm.source} (channel only)` : 'Source unknown') : `${o.channel} marketplace`}</p>
                {o.match && cr && <p>Ad shows: {cr.claim}</p>}
                {o.survey && <p>Survey: “{o.survey}”</p>}
              </div>
              <div className="tl-step">
                <h5>Ordered <span style={{ fontWeight: 500, color: 'var(--muted)' }}>{fd(o.ts)}</span></h5>
                {o.items.map((i, k) => <p key={k}>{PRODUCTS[i.sku].name} · {i.colour} · ₹{i.price.toLocaleString('en-IN')}</p>)}
                <p>{o.payment} · {o.repeat ? 'Repeat customer' : 'First order'}{o.code ? ' · ' + o.code : ''}</p>
              </div>
              {o.status === 'RTO' ? (
                <div className="tl-step bad"><h5>RTO <Badge tone="coral">Not delivered</Badge></h5><p>COD refused or unreachable. Counted as RTO, not a return.</p></div>
              ) : (
                <div className="tl-step"><h5>Delivered <span style={{ fontWeight: 500, color: 'var(--muted)' }}>{fd(o.delivered!)}</span></h5></div>
              )}
              {rs.map(r => {
                const t = r.ticket ? store.tById.get(r.ticket) : null
                const k = store.retCost(r, costs)
                return (
                  <div key={r.id}>
                    {t && (
                      <div className="tl-step bad">
                        <h5>Ticket {t.id} <Badge tone="amber">{t.cls}</Badge></h5>
                        <p>“{t.text}”</p>
                        <p>{t.order ? 'Order ID on ticket' : 'No order ID, matched by phone'} · {t.conf} confidence</p>
                      </div>
                    )}
                    <div className="tl-step bad">
                      <h5>Returned <Badge tone="coral">{REASON_LABEL[r.reason]}</Badge></h5>
                      <p>{fd(r.initiated)} · dropdown: “{r.dropdown}”</p>
                      <p>{r.stage}{r.grade ? ' · QC grade ' + r.grade : ''}</p>
                      <p>Cost {inr(k.total)} + {inr(r.price)} refunded</p>
                    </div>
                  </div>
                )
              })}
              {!rs.length && o.status !== 'RTO' && <div className="tl-step"><h5>Kept <Badge tone="lime">Retained</Badge></h5></div>}
            </div>
            <p className="src">Synthetic demo order · joined across Meta, Shopify, Freshdesk, returns sheet and QC.</p>
          </div>
        </>
      ) : null}
    </Overlay>
  )
}

export function Guide({ open, onClose, onTry }: { open: boolean; onClose: () => void; onTry: () => void }) {
  const steps = [
    ['Filter', 'Period, channel and bag in the header apply across tabs; cards with a fixed scope say so.'],
    ['Read the overview', 'Return rate vs the 12% target, trend, worst spots, what to fix.'],
    ['Drill in', 'Returns: why. Ads: which ads pay after returns. Operations: cost and stock.'],
    ['Trace an order', 'Type an order ID in search to see ad → order → ticket → return → cost.'],
    ['Act', 'Actions turn findings into owned tasks with a baseline and target.'],
  ]
  return (
    <Overlay open={open} onClose={onClose} kind="modal">
      <div className="row"><h3>How to use this</h3><span className="spacer" /><button className="btn" onClick={onClose} aria-label="Close"><X size={15} /></button></div>
      <div className="steps">
        {steps.map(([b, s], i) => <div className="step" key={b}><span className="n">{i + 1}</span><div><b>{b}</b><span>{s}</span></div></div>)}
      </div>
      <div className="inset" style={{ marginTop: 14, fontSize: 12.5, color: 'var(--muted)' }}>
        All order-level data is a synthetic sample calibrated to the 26 Nov discovery call (₹38 cr revenue, 21-22% website returns, 31% Myntra, 13-14% Amazon, ~40% attribution). Swap in Shopify, returns sheet, Meta and Freshdesk exports to go live.
      </div>
      <div className="row" style={{ marginTop: 14 }}><span className="spacer" /><button className="btn dark" onClick={onTry}>Trace a sample order</button></div>
    </Overlay>
  )
}
