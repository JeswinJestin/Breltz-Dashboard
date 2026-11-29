import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, Download, Grid3x3, LineChart as LineIc, Megaphone, PackageX, RotateCcw, Tag, Truck, Wallet, Zap } from 'lucide-react'
import type { Costs, Filters, Store } from '../data/store'
import { PRODUCTS, REASON_LABEL } from '../data/generate'
import type { Reason } from '../data/generate'
import { fdShort, inr, int, monthLabel, pct, pts } from '../lib/format'
import { Badge, C, Card, ChartTip, CountUp } from '../components/ui'
import type { Tab } from '../components/Hero'

const heatBg = (v: number | null) => {
  if (v == null) return { background: '#f5f6f8', color: '#a7adb5' }
  const t = Math.max(0, Math.min(1, (v - 0.05) / 0.45))
  // sequential: one hue (purple), light to dark
  const l = 96 - t * 52, s = 40 + t * 45
  return { background: `hsl(252 ${s}% ${l}%)`, color: t > 0.55 ? '#fff' : '#2b2160' }
}

export default function Overview({ store, f, costs, go, setFilters, openOrder }: { store: Store; f: Filters; costs: Costs; go: (t: Tab) => void; setFilters: (f: Filters) => void; openOrder: (id: string) => void }) {
  const ov = useMemo(() => store.overview(f, costs), [store, f, costs])
  const trend = useMemo(() => {
    const a = store.monthly(o => o.items[0].sku === 'COM'), b = store.monthly(o => o.items[0].sku !== 'COM')
    return store.D.months.map((m, i) => ({ m: monthLabel(m), Commuter: a[i], Rest: b[i] }))
  }, [store])
  const ads = useMemo(() => store.creatives(f, costs), [store, f, costs])
  const heat = useMemo(() => store.heat(f), [store, f])
  const [rf, setRf] = useState<'all' | Reason>('all')
  const [sf, setSf] = useState<string>('all')
  /** Newest first is the truthful order for "latest", but new returns are all at the
      first stage, so the table alone looks like nothing ever moves. The stage mix
      below shows the whole pipeline, and the stage filter reaches the settled ones. */
  const STAGES = ['Pickup pending', 'Reverse transit', 'QC pending', 'QC complete', 'Resolved'] as const
  const stageMix = useMemo(() => {
    const n: Record<string, number> = {}
    for (const r of store.returnsFor(f)) n[r.stage] = (n[r.stage] ?? 0) + 1   // one pass, not one per stage
    return STAGES.map(st => ({ k: st, v: n[st] ?? 0 })).filter(x => x.v > 0)
  }, [store, f])
  const latest = useMemo(
    () => store.latestReturns(f, 60, r => (rf === 'all' || r.reason === rf) && (sf === 'all' || r.stage === sf)),
    [store, f, rf, sf])
  const rows = latest.slice(0, 8)

  const monthsBars = useMemo(() => {
    const s = store.monthly(o => f.product === 'All' || o.items[0].sku === f.product, f.channel)
    return store.D.months.map((m, i) => ({ m: monthLabel(m), v: s[i] })).filter(x => x.v != null)
  }, [store, f])
  const barMax = Math.max(0.12, ...monthsBars.map(b => b.v ?? 0)) * 1.12
  const rr = ov.rr.rate, delta = rr - ov.pr.rate, max = 0.4, target = 0.12
  const lastC = trend.filter(t => t.Commuter != null).slice(-1)[0]
  const febC = trend[2]?.Commuter ?? 0
  const spendT = ads.reduce((x, a) => x + a.spend, 0)
  const metaRoas = spendT ? ads.reduce((x, a) => x + a.roas * a.spend, 0) / spendT : 0
  const netRoas = spendT ? ads.reduce((x, a) => x + a.net * a.spend, 0) / spendT : 0
  const cov = useMemo(() => store.coverage(f), [store, f])
  const matched = cov[0].v + cov[1].v
  const costRows = [
    { k: 'Reverse pickup', v: ov.cost.pickup, c: C.purple }, { k: 'Seconds-sale loss', v: ov.cost.sec, c: C.coral },
    { k: 'Lost forward shipping', v: ov.cost.fwd, c: C.lime }, { k: 'QC + repack', v: ov.cost.qc, c: C.grey },
  ]
  const issues = useMemo(() => {
    const L = store.scoped({ ...f, channel: 'All', product: 'All', colour: 'All' })
    const c2 = store.rate(L, o => o.creative === 'C2'), c4 = store.rate(L, o => o.creative === 'C4')
    const my = store.rate(L, o => o.channel === 'Myntra' && o.items[0].sku === 'COM'), am = store.rate(L, o => o.channel === 'Amazon' && o.items[0].sku === 'COM')
    const col = store.rate(L, o => o.channel === 'Website' && o.items[0].sku === 'COM' && o.items[0].colour !== 'Black'), blk = store.rate(L, o => o.channel === 'Website' && o.items[0].sku === 'COM' && o.items[0].colour === 'Black')
    return [
      { ic: <Megaphone size={17} />, tone: C.coral, bg: '#fcebe7', t: '16" claim on a 15.6" bag', s: `vs ${pct(c4.rate, 0)} studio ad`, v: pct(c2.rate, 0), tab: 'ads' as Tab },
      { ic: <Tag size={17} />, tone: C.coral, bg: '#fcebe7', t: 'Myntra shows the old bag', s: `vs ${pct(am.rate, 0)} on Amazon`, v: pct(my.rate, 0), tab: 'ads' as Tab },
      { ic: <Zap size={17} />, tone: C.amber, bg: '#fbf2df', t: 'Sage & Rose colour gap', s: `vs ${pct(blk.rate, 0)} Black`, v: pct(col.rate, 0), tab: 'returns' as Tab },
      { ic: <Truck size={17} />, tone: C.purple, bg: '#efebff', t: 'Commuter stock in returns', s: 'units not sellable today', v: int(store.pipeline({ ...f, channel: 'All', product: 'All', colour: 'All' }, costs).commuter), tab: 'operations' as Tab },
    ]
  }, [store, f, costs])

  const exportCsv = () => {
    const head = 'return_id,order_id,date,product,colour,channel,ticket_reason,dropdown,stage,grade,refund_inr'
    const body = latest.map(r => [r.id, r.order, new Date(r.initiated).toISOString().slice(0, 10), PRODUCTS[r.sku].name, r.colour, r.channel, `"${r.cls ?? 'Not stated'}"`, `"${r.dropdown}"`, r.stage, r.grade ?? '', r.price].join(','))
    const blob = new Blob([[head, ...body].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `breltz-returns-${rf}-${sf === 'all' ? 'all' : sf.replace(/ /g, '-').toLowerCase()}-${f.period}d.csv`; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <>
      <div className="grid g3">
        <Card icon={<RotateCcw size={14} />} title="Customer return rate" aside={<>Target <b>12%</b></>}>
          <div className="big"><span className="v num"><CountUp value={rr} format={v => pct(v)} /></span><Badge tone={delta > 0.0005 ? 'coral' : delta < -0.0005 ? 'lime' : ''}>{Math.abs(delta) < 0.0005 ? 'flat' : pts(delta)}</Badge></div>
          <div className="sub">vs previous {f.period} days · <b>{int(ov.rr.ret)}</b> returns</div>
          <div className="meter" aria-label={`Return rate ${pct(rr)} against 12% target`}>
            <div className="meter-track">
              <div className="meter-fill" style={{ width: `${(Math.min(rr, target) / max) * 100}%` }} />
              {rr > target && <div className="meter-hatch" style={{ width: `${((rr - target) / max) * 100}%` }} />}
            </div>
            <div className="meter-ticks">{[0, 10, 20, 30, 40].map(t => <span key={t} style={{ left: `${(t / 40) * 100}%` }}>{t}%</span>)}</div>
            <div className="meter-pin" style={{ left: `${(Math.min(rr, max) / max) * 100}%` }}>
              <span className="pin-label">{((rr - target) * 100).toFixed(1)} pts <Badge tone="purple">to close</Badge></span>
            </div>
          </div>
          <div style={{ marginTop: 74 }}>
            <div className="row" style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>Monthly return rate<span className="spacer" />{monthsBars.length} months</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 72, position: 'relative' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: `${(target / barMax) * 72}px`, borderTop: '1.5px dashed #8db33a', zIndex: 1 }} title="12% target" />
              {monthsBars.map((b, i) => (
                <div key={b.m} title={`${b.m}: ${pct(b.v ?? 0)}`} style={{ flex: 1, height: `${Math.max(6, ((b.v ?? 0) / barMax) * 72)}px`, borderRadius: 5, background: i === monthsBars.length - 1 ? C.purple : (b.v ?? 0) <= target ? C.lime : '#dfe2e6' }} />
              ))}
            </div>
            <div className="row" style={{ fontSize: 11, color: 'var(--faint)', marginTop: 4 }}>{monthsBars[0]?.m}<span className="spacer" /><span style={{ color: '#4f6b14' }}>- - 12% target</span><span className="spacer" />{monthsBars[monthsBars.length - 1]?.m}</div>
          </div>
          <div className="mini-stats" style={{ paddingTop: 16 }} title="Website orders">
            <div><span>Website kept</span><b className="num">{ov.split ? pct(ov.split.kept, 0) : '–'}</b></div>
            <div><span>Returned</span><b className="num">{ov.split ? pct(ov.split.returned, 0) : '–'}</b></div>
            <div><span>RTO (COD)</span><b className="num">{ov.split ? pct(ov.split.rto, 0) : '–'}</b></div>
          </div>
        </Card>

        <Card icon={<LineIc size={14} />} title="Commuter vs catalogue" aside={<>Website · <b>12 mo</b></>} delay={0.06}>
          <div className="big"><span className="v num"><CountUp value={lastC?.Commuter ?? 0} format={v => pct(v, 0)} /></span><Badge tone="coral">{pts((lastC?.Commuter ?? 0) - febC, 0)} since Feb</Badge></div>
          <div className="sub">Commuter return rate, latest mature month</div>
          <div className="chart" style={{ marginTop: 8 }}>
            <ResponsiveContainer>
              <LineChart data={trend} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#eef0f2" />
                <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#a7adb5' }} interval="preserveStartEnd" minTickGap={14} />
                <YAxis tickFormatter={v => `${Math.round(v * 100)}%`} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#a7adb5' }} domain={[0, 0.4]} ticks={[0, 0.2, 0.4]} />
                <ReferenceLine x="Feb" stroke="#c3c8cf" strokeDasharray="3 4" label={{ value: 'v2', position: 'top', fontSize: 10, fill: '#7a818b' }} />
                <ReferenceLine x="Mar" stroke="#c3c8cf" strokeDasharray="3 4" label={{ value: '16"', position: 'top', fontSize: 10, fill: '#7a818b' }} />
                <ReferenceLine x="Apr" stroke="#c3c8cf" strokeDasharray="3 4" label={{ value: 'Riya', position: 'top', fontSize: 10, fill: '#7a818b' }} />
                <Tooltip content={<ChartTip fmt={v => pct(v)} />} cursor={{ stroke: '#d4d8dd', strokeDasharray: '3 3' }} />
                <Line dataKey="Rest" name="Rest of range" stroke={C.grey} strokeWidth={2} dot={false} />
                <Line dataKey="Commuter" name="Commuter 28L" stroke={C.purple} strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="legend"><span><i style={{ background: C.purple }} />Commuter 28L</span><span><i style={{ background: C.grey }} />Rest of range</span></div>
        </Card>

        <Card icon={<Megaphone size={14} />} title="Meta ads after returns" aside={f.channel === 'Amazon' || f.channel === 'Myntra' ? 'Website only' : <>Meta <b>{metaRoas.toFixed(1)}x</b></>} className="span-wide" delay={0.12}>
          {f.channel === 'Amazon' || f.channel === 'Myntra' ? <div className="empty">Meta ads drive website orders. Choose All or Website.</div> : <>
            <div className="big"><span className="v num"><CountUp value={netRoas} format={v => v.toFixed(1) + 'x'} /></span><Badge tone="coral">{pct(netRoas / metaRoas - 1, 0)}</Badge></div>
            <div className="sub">ROAS after returns and return costs</div>
            <div className="chart-sm" style={{ marginTop: 8 }}>
              <ResponsiveContainer>
                <BarChart data={ads.map(a => ({ n: a.cr.short, Meta: a.roas, After: a.net }))} margin={{ top: 6, right: 0, left: -26, bottom: 0 }} barGap={2}>
                  <XAxis dataKey="n" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 10, fill: '#7a818b' }} tickFormatter={(v: string) => v.split(' ')[0].replace('Advantage+', 'Adv+')} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#a7adb5' }} tickFormatter={v => v + 'x'} ticks={[0, 2, 4]} />
                  <Tooltip content={<ChartTip fmt={v => v.toFixed(1) + 'x'} />} cursor={{ fill: '#f5f6f8' }} />
                  <Bar dataKey="Meta" name="Meta ROAS" fill={C.grey} radius={[4, 4, 0, 0]} maxBarSize={14} />
                  <Bar dataKey="After" name="After returns" radius={[4, 4, 0, 0]} maxBarSize={14}>
                    {ads.map(a => <Cell key={a.cr.id} fill={a.flag[0] === 'bad' ? C.coral : C.lime} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="inset" style={{ marginTop: 12 }}>
              <div className="inset-grid">
                <div><span>Orders tied to an ad</span><b className="num">{pct(matched, 0)}</b></div>
                <div><span>Claim flags</span><b>{ads.filter(a => a.flag[0] !== 'good' && a.flag[0] !== 'n').length}</b></div>
                <div><span>Worst ad</span><b className="num">{pct(Math.max(...ads.map(a => a.rr)), 0)}</b></div>
              </div>
              <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--muted)' }}>Bars per creative, grey = Meta, lime = after returns. <button className="link" onClick={() => go('ads')}>Open ads</button></div>
            </div>
          </>}
        </Card>
      </div>

      <div className="grid g21 mt">
        <Card icon={<Grid3x3 size={14} />} title="Where returns concentrate" aside="All channels · tap a cell" delay={0.1}>
          <div className="heat" role="table">
            <span /><span className="h">Website</span><span className="h">Amazon</span><span className="h">Myntra</span>
            {heat.map(h => (
              <div key={h.label} style={{ display: 'contents' }}>
                <span className="l"><i className="sw" style={{ background: h.colour === 'Sage Green' ? '#9caf88' : h.colour === 'Dusty Rose' ? '#d6a1a0' : h.sku === 'COM' ? '#22262b' : '#c3c8cf' }} />{h.label}</span>
                {h.cells.map((v, i) => (
                  <button key={i} className="c num" style={heatBg(v)} title={v == null ? 'Too few orders' : pct(v)}
                    onClick={() => { setFilters({ ...f, product: h.sku, colour: h.colour ?? 'All', channel: (['Website', 'Amazon', 'Myntra'] as const)[i] }); go('returns') }}>
                    {v == null ? '–' : pct(v, 0)}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="legend" style={{ marginTop: 12 }}><span>Lighter = fewer returns</span><span style={{ display: 'inline-flex', gap: 2 }}>{[0.08, 0.18, 0.28, 0.38, 0.48].map(v => <i key={v} style={{ ...heatBg(v), width: 22, height: 8, margin: 0 }} />)}</span></div>
        </Card>

        <Card icon={<Wallet size={14} />} title="Cost of handling returns" aside={`${f.period} days`} delay={0.14}>
          <div style={{ position: 'relative', height: 190 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={costRows} dataKey="v" nameKey="k" innerRadius="74%" outerRadius="96%" paddingAngle={2} stroke="none" cornerRadius={5}>
                  {costRows.map(r => <Cell key={r.k} fill={r.c} />)}
                </Pie>
                <Tooltip content={<ChartTip fmt={v => inr(v)} />} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', textAlign: 'center' }}>
              <div><div className="num" style={{ fontSize: 24, fontWeight: 600 }}>{inr(ov.cost.total)}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>+ {inr(ov.retv)}<br />refunded</div></div>
            </div>
          </div>
          <div className="hbars" style={{ marginTop: 8 }}>
            {costRows.map(r => <div key={r.k} className="hbar" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: r.c, marginRight: 8 }} />{r.k}</span><span className="v">{pct(r.v / ov.cost.total, 0)}</span></div>)}
          </div>
        </Card>
      </div>

      <div className="grid g12 mt">
        <Card icon={<PackageX size={14} />} title={'The "30%" number, split'} aside="Website" delay={0.1}>
          {ov.split ? <>
            <div className="split">
              <div style={{ width: `${ov.split.kept * 100}%`, background: C.lime }}>Kept {pct(ov.split.kept, 0)}</div>
              <div style={{ width: `${ov.split.returned * 100}%`, background: C.purple }}>{pct(ov.split.returned, 0)}</div>
              <div style={{ width: `${Math.max(ov.split.rto, 0.05) * 100}%`, background: C.coral }}>{pct(ov.split.rto, 0)}</div>
            </div>
            <div className="inset-grid" style={{ marginTop: 16 }}>
              <div><span>Customer returns</span><b className="num" style={{ color: C.purple }}>{pct(ov.split.returned)}</b></div>
              <div><span>RTO (COD)</span><b className="num" style={{ color: C.coral }}>{pct(ov.split.rto)}</b></div>
              <div><span>All back</span><b className="num">{pct(ov.split.returned + ov.split.rto)}</b></div>
            </div>
            <div className="inset" style={{ marginTop: 14, fontSize: 12.5, color: 'var(--muted)' }}>Two problems, two fixes: RTO is COD delivery; returns are expectations.</div>
          </> : <div className="empty">Choose All or Website.</div>}
        </Card>

        <Card icon={<Zap size={14} />} title="Fix first" aside="All channels" delay={0.14}>
          {issues.map(i => (
            <div className="issue" key={i.t}>
              <span className="ic" style={{ background: i.bg, color: i.tone }}>{i.ic}</span>
              <div><b>{i.t}</b><span>{i.s}</span></div>
              <button className="btn" onClick={() => go(i.tab)} aria-label={'Open ' + i.t}><span className="val num">{i.v}</span><ArrowRight size={15} /></button>
            </div>
          ))}
        </Card>
      </div>

      <Card className="mt" title={<span style={{ fontSize: 19, color: 'var(--ink)', fontWeight: 600, letterSpacing: '-0.02em' }}>Latest returns</span>}
        aside={<div className="row">
          <label className="btn" style={{ paddingRight: 8 }}>
            <select value={rf} onChange={e => setRf(e.target.value as 'all' | Reason)} style={{ border: 0, background: 'none', outline: 0 }} aria-label="Filter by reason">
              <option value="all">All reasons</option>{Object.entries(REASON_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="btn" style={{ paddingRight: 8 }}>
            <select value={sf} onChange={e => setSf(e.target.value)} style={{ border: 0, background: 'none', outline: 0 }} aria-label="Filter by stage">
              <option value="all">All stages</option>{STAGES.map(st => <option key={st} value={st}>{st}</option>)}
            </select>
          </label>
          <button className="btn dark" onClick={exportCsv}><Download size={14} />Export CSV</button>
        </div>} delay={0.16}>
        <div className="stage-mix" aria-label="Where these returns are in the pipeline">
          {stageMix.map(st => (
            <button key={st.k} className={'stage-pip' + (sf === st.k ? ' on' : '')} onClick={() => setSf(sf === st.k ? 'all' : st.k)}
              aria-pressed={sf === st.k} title={`${st.v} at ${st.k}`}>
              <b className="num">{int(st.v)}</b><span>{st.k}</span>
            </button>
          ))}
        </div>
        <div className="tbl-wrap">
          <table className="tbl stack">
            <thead><tr><th>Order</th><th>Bag</th><th>Channel</th><th>Reason</th><th>Stage</th><th>Date</th><th className="n">Refund</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="click" onClick={() => openOrder(r.order)}>
                  <td data-l="Order"><b>{r.order}</b></td>
                  <td data-l="Bag">{PRODUCTS[r.sku].name.split(' ')[0]} · {r.colour}</td>
                  <td data-l="Channel">{r.channel}</td>
                  <td data-l="Reason"><Badge tone={r.cls ? 'amber' : ''}>{r.cls ?? r.dropdown}</Badge></td>
                  <td data-l="Stage" className="hide-m">{r.stage}</td>
                  <td data-l="Date">{fdShort(r.initiated)}</td>
                  <td data-l="Refund" className="n">₹{r.price.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7} className="empty">No returns match.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
