import { animate, motion, useInView } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export const C = { lime: '#8db33a', lime2: '#b7d43f', purple: '#7b5cf5', coral: '#e0664f', grey: '#c3c8cf', greyD: '#8c939c', deep: '#1c3512', amber: '#c98a1b' }

export function Card({ icon, title, aside, children, className = '', delay = 0 }: { icon?: ReactNode; title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.section className={'card ' + className} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}>
      {(title || aside) && (
        <div className="card-head">
          <div className="card-title">{icon && <span className="ic">{icon}</span>}{title}</div>
          {aside && <div className="card-aside">{aside}</div>}
        </div>
      )}
      {children}
    </motion.section>
  )
}

export function Badge({ children, tone = '' }: { children: ReactNode; tone?: '' | 'purple' | 'lime' | 'coral' | 'amber' }) {
  return <span className={'badge ' + tone}>{children}</span>
}

/** Animated number that counts up once when it scrolls into view. */
export function CountUp({ value, format }: { value: number; format: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [v, setV] = useState(value)
  const first = useRef(true)
  useEffect(() => {
    if (!inView) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setV(value); return }
    const from = first.current ? 0 : v
    first.current = false
    const c = animate(from, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: setV })
    return () => c.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView])
  return <span ref={ref}>{format(v)}</span>
}

interface TipPayload { name?: string; value?: number | string; color?: string; payload?: Record<string, unknown>; dataKey?: string | number }
export function ChartTip({ active, payload, label, fmt, labelFmt }: { active?: boolean; payload?: TipPayload[]; label?: string | number; fmt?: (v: number, name?: string) => string; labelFmt?: (l: string | number) => string }) {
  if (!active || !payload || !payload.length) return null
  return (
    <div className="tip">
      {label !== undefined && <div className="tip-t">{labelFmt ? labelFmt(label) : label}</div>}
      {payload.filter(p => p.value !== null && p.value !== undefined).map((p, i) => (
        <div className="tip-r" key={i}>
          <span><i style={{ background: p.color }} />{p.name}</span>
          <b>{fmt ? fmt(Number(p.value), p.name) : String(p.value)}</b>
        </div>
      ))}
    </div>
  )
}

export function HBars({ rows, color = C.lime, fmt, max }: { rows: { k: string; v: number; label?: string; color?: string }[]; color?: string; fmt: (v: number) => string; max?: number }) {
  const m = max ?? Math.max(...rows.map(r => (Number.isFinite(r.v) ? r.v : 0)), 1e-9)
  return (
    <div className="hbars">
      {rows.map((r, i) => (
        <div className="hbar" key={r.k} title={`${r.k}: ${fmt(r.v)}`}>
          <span>{r.label ?? r.k}</span>
          <div className="t"><motion.b initial={{ width: 0 }} animate={{ width: `${Number.isFinite(r.v) ? (r.v / m) * 100 : 0}%` }} transition={{ duration: 0.7, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }} style={{ background: r.color ?? color }} /></div>
          <span className="v">{fmt(r.v)}</span>
        </div>
      ))}
    </div>
  )
}

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="page-title">
      <div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
      {children}
    </div>
  )
}

export const Src = ({ children }: { children: ReactNode }) => <div className="src">{children}</div>
