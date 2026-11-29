import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { getStore } from './data/store'
import type { Costs, Filters, Store } from './data/store'
import { Hero, TABS } from './components/Hero'
import type { Tab } from './components/Hero'
import { Guide, Journey } from './components/Overlays'
import Actions, { seedActions } from './pages/Actions'
import type { Action } from './pages/Actions'

import Overview from './pages/Overview'
import Returns from './pages/Returns'
import Ads from './pages/Ads'
import Operations from './pages/Operations'
import Data from './pages/Data'

const readTab = (): Tab => { const h = window.location.hash.slice(1) as Tab; return TABS.some(t => t.id === h) ? h : 'overview' }

function Skeleton() {
  return <div className="grid g3">{[0, 1, 2].map(i => <div className="skeleton" key={i} />)}</div>
}

export default function App() {
  const [store, setStore] = useState<Store | null>(null)
  const [tab, setTab] = useState<Tab>(readTab)
  const [filters, setFilters] = useState<Filters>({ period: 90, channel: 'All', product: 'All', colour: 'All' })
  /** The header reacts to a filter instantly; the charts, which cost a few hundred
      milliseconds to rebuild, follow on a deferred render that React can interrupt.
      Without this the whole page re-renders in one blocking chunk, so the header
      freezes mid-change and reads as a wobble. */
  const fDeferred = useDeferredValue(filters)
  const [costs, setCosts] = useState<Costs>({ qc: 40, fwd: 85, sec: 40 })
  const [order, setOrder] = useState<string | null>(null)
  const [guide, setGuide] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [actions, setActions] = useState<Action[]>([])

  // Build the dataset after first paint so the hero renders instantly.
  useEffect(() => {
    const id = window.setTimeout(() => { const s = getStore(); setStore(s)
      let saved: Action[] | null = null
      try { const raw = window.localStorage.getItem('breltz-actions-v1'); if (raw) saved = JSON.parse(raw) } catch { saved = null }
      setActions(saved && saved.length ? saved : seedActions(s)) }, 30)
    return () => window.clearTimeout(id)
  }, [])
  useEffect(() => {
    const on = () => setTab(readTab())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 2400); return () => window.clearTimeout(t) }, [toast])

  const go = useCallback((t: Tab) => {
    if (window.location.hash.slice(1) !== t) window.location.hash = t
    setTab(t)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])
  const openOrder = useCallback((id: string) => setOrder(id), [])
  const onSearch = (q: string) => {
    if (!store) return
    const o = store.findOrder(q)
    if (o) setOrder(o.id); else setToast(`No order “${q.trim()}”. Try ${store.sampleOrder()}`)
  }
  const headline = useMemo(() => {
    if (!store) return null
    const ov = store.overview(fDeferred, costs)
    return { rr: ov.rr.rate, rrDelta: ov.rr.rate - ov.pr.rate, margin: 9 }
  }, [store, fDeferred, costs])
  useEffect(() => { if (!actions.length) return; try { window.localStorage.setItem('breltz-actions-v1', JSON.stringify(actions)) } catch { /* storage unavailable */ } }, [actions])
  const alerts = actions.filter(a => a.p === 'High' && a.s !== 'Done').length

  return (
    <div className="frame">
      <Hero tab={tab} onTab={go} filters={filters} setFilters={setFilters} onSearch={onSearch} onGuide={() => setGuide(true)} alerts={alerts} headline={headline} />
      <main className="content">
        {!store ? <Skeleton /> : (
                      <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {tab === 'overview' && <Overview store={store} f={fDeferred} costs={costs} go={go} setFilters={setFilters} openOrder={openOrder} />}
                {tab === 'returns' && <Returns store={store} f={fDeferred} openOrder={openOrder} />}
                {tab === 'ads' && <Ads store={store} f={fDeferred} costs={costs} />}
                {tab === 'operations' && <Operations store={store} f={fDeferred} costs={costs} setCosts={setCosts} openOrder={openOrder} />}
                {tab === 'actions' && <Actions actions={actions} setActions={setActions} />}
                {tab === 'data' && <Data store={store} />}
              </motion.div>
            </AnimatePresence>
        )}
        <footer className="src" style={{ marginTop: 24, textAlign: 'center' }}>Breltz Returns Intelligence · prototype · synthetic data calibrated to the 26 Nov 2026 discovery call</footer>
      </main>
      {store && <Journey store={store} id={order} costs={costs} onClose={() => setOrder(null)} />}
      <Guide open={guide} onClose={() => setGuide(false)} onTry={() => { setGuide(false); if (store) setOrder(store.sampleOrder()) }} />
      <AnimatePresence>{toast && <motion.div className="toast" role="status" initial={{ opacity: 0, y: 10, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 10, x: '-50%' }}>{toast}</motion.div>}</AnimatePresence>
    </div>
  )
}
