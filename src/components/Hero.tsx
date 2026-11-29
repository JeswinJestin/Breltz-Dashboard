import { AnimatePresence, motion } from 'motion/react'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Bell, BookOpen, ChevronDown, LogOut, Mail, RotateCcw, Search, Settings, TrendingDown, TrendingUp, X } from 'lucide-react'
import type { Filters, Period } from '../data/store'
import { greeting } from '../lib/format'

export type Tab = 'overview' | 'returns' | 'ads' | 'operations' | 'actions' | 'data'
export const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' }, { id: 'returns', label: 'Returns' }, { id: 'ads', label: 'Ads' },
  { id: 'operations', label: 'Operations' }, { id: 'actions', label: 'Actions' }, { id: 'data', label: 'Data' },
]

/** Motion-blurred vertical streaks in forest green and lime, drawn once from a fixed seed.
    Memoised: it takes no props and must never re-render, because re-rasterising a
    260-rect SVG blur on every filter change is what made the header wobble. */
const Streaks = memo(function Streaks() {
  const rects = useMemo(() => {
    let s = 7
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    const out: { x: number; w: number; y: number; h: number; c: string; o: number }[] = []
    for (let i = 0; i < 260; i++) {
      const x = r() * 1600
      const centre = Math.exp(-Math.pow((x - 1000) / 380, 2))
      const bright = r() < 0.25 + centre * 0.55
      const c = bright ? (r() < 0.5 ? '#c9dd4a' : '#a5c23a') : r() < 0.5 ? '#3f6a1c' : '#28471a'
      out.push({ x, w: 2 + r() * 14, y: -40 + r() * 120, h: 200 + r() * 320, c, o: bright ? 0.35 + centre * 0.55 : 0.5 + r() * 0.4 })
    }
    return out
  }, [])
  return (
    <svg viewBox="0 0 1600 420" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id="mb" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="2.2 26" /></filter>
        <radialGradient id="glow" cx="62%" cy="58%" r="45%"><stop offset="0" stopColor="#d8e86a" stopOpacity=".55" /><stop offset="1" stopColor="#d8e86a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1600" height="420" fill="#14290e" />
      <g filter="url(#mb)" className="streaks">
        {rects.map((q, i) => <rect key={i} x={q.x} y={q.y} width={q.w} height={q.h} fill={q.c} opacity={q.o} />)}
      </g>
      <rect width="1600" height="420" fill="url(#glow)" />
    </svg>
  )
})


/** Who is signed in, plus the settings entry points. Closes on Escape, outside click or blur. */
function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [open])
  return (
    <div className="profile" ref={wrap}>
      <button className="avatar" aria-haspopup="menu" aria-expanded={open} aria-label="Account: Aditya Menon" onClick={() => setOpen(o => !o)}>AM</button>
      <AnimatePresence>
        {open && (
          <motion.div className="profile-pop" role="menu" aria-label="Account"
            initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}>
            <div className="profile-id">
              <div className="avatar lg" aria-hidden="true">AM</div>
              <div>
                <b>Aditya Menon</b>
                <span>Founder &amp; CEO · Breltz Bags</span>
              </div>
            </div>
            <div className="profile-meta">
              <span><Mail size={13} /> aditya@breltz.in</span>
              <span className="profile-ws">Workspace <b>Breltz · Returns Intelligence</b></span>
              <span className="profile-ws">Plan <b>Pilot</b> · Data to 26 Nov 2026</span>
            </div>
            <div className="profile-acts">
              <button role="menuitem" type="button"><Settings size={15} /> Settings</button>
              <button role="menuitem" type="button"><LogOut size={15} /> Sign out</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Approximate product colours, for the active-colour chip. */
const SWATCH: Record<string, string> = { Black: '#2b2f36', 'Sage Green': '#9aa87c', 'Dusty Rose': '#c08f86', Navy: '#2f3f5c', Olive: '#6f7540', Red: '#b4453a', Blue: '#3a6ea5' }

const ChevronSel = () => <ChevronDown size={15} strokeWidth={2.2} />

export function Hero({ tab, onTab, filters, setFilters, onSearch, onGuide, alerts, headline }: {
  tab: Tab; onTab: (t: Tab) => void; filters: Filters; setFilters: (f: Filters) => void
  onSearch: (q: string) => void; onGuide: () => void; alerts: number
  headline: { rr: number; rrDelta: number; margin: number } | null
}) {
  const [q, setQ] = useState('')
  const tabsRef = useRef<HTMLElement>(null)
  useEffect(() => { tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }, [tab])
  const dirty = filters.period !== 90 || filters.channel !== 'All' || filters.product !== 'All' || filters.colour !== 'All'
  const today = new Date('2026-11-26T12:00:00Z').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return (
    <header className="hero">
      <div className="hero-bg"><Streaks /></div>
      <div className="hero-top">
        <div>
          <div className="hero-date">{today}<span className="asof"> · Data as of close</span></div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            {greeting()}<b>Breltz Bags</b>
          </motion.h1>
          {headline && (
            <div className="chips">
              <span className="chip-dark">{headline.rrDelta > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} Returns <b>{(headline.rr * 100).toFixed(1)}%</b></span>
              <span className="chip-dark">Target <b>12%</b></span>
              <span className="chip-dark">Margin <b>{headline.margin}%</b></span>
            </div>
          )}
        </div>
        <div className="icon-btns">
          <button className="icon-btn" aria-label="How to use this dashboard" onClick={onGuide}><BookOpen size={17} /></button>
          <button className="icon-btn" aria-label={`${alerts} priority actions`} onClick={() => onTab('actions')}><Bell size={17} />{alerts > 0 && <span className="dot">{alerts}</span>}</button>
          <ProfileMenu />
        </div>
      </div>
      <div className="hero-bottom">
        <nav className="tabs" role="tablist" aria-label="Sections" ref={tabsRef}>
          {TABS.map(t => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className="tab" onClick={() => onTab(t.id)}>
              {tab === t.id && <motion.span layoutId="tabbg" className="tab-bg" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
              {t.label}
            </button>
          ))}
        </nav>
        <div className="hero-tools">
          <label className="glass-select">
            <span className="sr">Period</span>
            <select value={filters.period} onChange={e => setFilters({ ...filters, period: +e.target.value as Period })}>
              <option value={90}>Last 90 days</option><option value={180}>Last 6 months</option><option value={365}>Last 12 months</option>
            </select><ChevronSel />
          </label>
          <label className="glass-select">
            <span className="sr">Channel</span>
            <select value={filters.channel} onChange={e => setFilters({ ...filters, channel: e.target.value as Filters['channel'] })}>
              <option value="All">All channels</option><option>Website</option><option>Amazon</option><option>Myntra</option>
            </select><ChevronSel />
          </label>
          <label className="glass-select">
            <span className="sr">Product</span>
            <select value={filters.product} onChange={e => setFilters({ ...filters, product: e.target.value as Filters['product'] })}>
              <option value="All">All bags</option><option value="COM">Commuter 28L</option><option value="DAY">Daypack 20L</option><option value="VOY">Voyager 40L</option><option value="SCH">School Bag</option>
            </select><ChevronSel />
          </label>
          {filters.colour !== 'All' && (
            <button className="glass-chip" onClick={() => setFilters({ ...filters, colour: 'All' })} aria-label={`Colour ${filters.colour}. Clear colour filter`}>
              <i className="sw" style={{ background: SWATCH[filters.colour] ?? '#888' }} />{filters.colour}<X size={13} />
            </button>
          )}
          {dirty && <button className="glass-reset" onClick={() => setFilters({ period: 90, channel: 'All', product: 'All', colour: 'All' })}><RotateCcw size={14} />Reset</button>}
          <form className="search" role="search" onSubmit={e => { e.preventDefault(); if (q.trim()) onSearch(q) }}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Trace an order" aria-label="Trace an order by ID" />
            <button type="submit" aria-label="Trace order"><Search size={17} /></button>
          </form>
        </div>
      </div>
    </header>
  )
}
