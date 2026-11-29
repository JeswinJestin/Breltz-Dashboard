import { generate, PRODUCTS, REASON_LABEL } from './generate'
import type { Channel, Creative, Dataset, Order, Ret, Sku, Ticket } from './generate'

export type Period = 90 | 180 | 365
export interface Filters { period: Period; channel: 'All' | Channel; product: 'All' | Sku; colour: 'All' | string }
export interface Costs { qc: number; fwd: number; sec: number }
export const DAY = 864e5
export const MATURE_DAYS = 21

export class Store {
  D: Dataset
  retBy = new Map<string, Ret[]>()
  oById = new Map<string, Order>()
  tById = new Map<string, Ticket>()
  cById = new Map<string, Creative>()
  TODAY: number
  constructor() {
    this.D = generate()
    this.TODAY = this.D.TODAY
    for (const r of this.D.returns) { const a = this.retBy.get(r.order); if (a) a.push(r); else this.retBy.set(r.order, [r]) }
    for (const o of this.D.orders) this.oById.set(o.id, o)
    for (const t of this.D.tickets) this.tById.set(t.id, t)
    for (const c of this.D.creatives) this.cById.set(c.id, c)
  }

  inScope(o: Order, f: Filters, opt: { period?: boolean; channel?: boolean; product?: boolean; colour?: boolean; offset?: number } = {}) {
    const off = opt.offset ?? 0
    const end = this.TODAY - off * DAY, start = end - f.period * DAY
    return (opt.period === false || (o.ts > start && o.ts <= end)) &&
      (opt.channel === false || f.channel === 'All' || o.channel === f.channel) &&
      (opt.product === false || f.product === 'All' || o.items[0].sku === f.product) &&
      (opt.colour === false || !f.colour || f.colour === 'All' || o.items[0].colour === f.colour)
  }
  /** Filtering 160k orders is the expensive step, and one render asks for the same
      slice eight or more times. Cache by filter so each distinct slice is built once.
      Callers treat the result as read-only; nothing sorts or mutates it in place. */
  private _scoped = new Map<string, Order[]>()
  scoped(f: Filters, opt?: Parameters<Store['inScope']>[2]) {
    const k = `${f.period}|${f.channel}|${f.product}|${f.colour ?? 'All'}|${opt?.period ?? 1}${opt?.channel ?? 1}${opt?.product ?? 1}${opt?.colour ?? 1}|${opt?.offset ?? 0}`
    let v = this._scoped.get(k)
    if (!v) {
      v = this.D.orders.filter(o => this.inScope(o, f, opt))
      if (this._scoped.size > 32) this._scoped.clear()
      this._scoped.set(k, v)
    }
    return v
  }
  mature(o: Order) { return o.ts <= this.TODAY - MATURE_DAYS * DAY }

  rate(list: Order[], pred: (o: Order) => boolean = () => true) {
    let del = 0, ret = 0
    for (const o of list) { if (o.status === 'RTO' || !this.mature(o) || !pred(o)) continue; del++; if (this.retBy.has(o.id)) ret++ }
    return { del, ret, rate: del ? ret / del : 0 }
  }
  retCost(r: Ret, c: Costs) {
    const sec = r.grade === 'C' ? (r.price * c.sec) / 100 : r.grade ? 0 : (r.price * 0.08 * c.sec) / 100
    return { pickup: r.pickupCost, qc: c.qc, fwd: c.fwd, sec, total: r.pickupCost + c.qc + c.fwd + sec }
  }
  /** The returns behind a filter, cached like scoped() — three callers ask for this
      same list on one render. Read-only, like scoped(). */
  private _retFor = new Map<string, Ret[]>()
  returnsFor(f: Filters) {
    const k = `${f.period}|${f.channel}|${f.product}|${f.colour ?? 'All'}`
    let v = this._retFor.get(k)
    if (!v) { v = this.returnsOf(this.scoped(f)); if (this._retFor.size > 32) this._retFor.clear(); this._retFor.set(k, v) }
    return v
  }
  returnsOf(list: Order[]) { const out: Ret[] = []; for (const o of list) { const rs = this.retBy.get(o.id); if (rs) out.push(...rs) } return out }

  overview(f: Filters, c: Costs) {
    const L = this.scoped(f)
    const prev = this.scoped(f, { offset: f.period })
    const rr = this.rate(L), pr = this.rate(prev)
    const web = L.filter(o => o.channel === 'Website')
    const cod = web.filter(o => o.payment === 'COD')
    const rto = cod.length ? cod.filter(o => o.status === 'RTO').length / cod.length : 0
    let gross = 0, retv = 0
    const cost = { pickup: 0, qc: 0, fwd: 0, sec: 0, total: 0 }
    for (const o of L) {
      if (o.status === 'RTO') continue
      gross += o.value
      const rs = this.retBy.get(o.id)
      if (rs) for (const r of rs) { retv += r.price; const k = this.retCost(r, c); cost.pickup += k.pickup; cost.qc += k.qc; cost.fwd += k.fwd; cost.sec += k.sec; cost.total += k.total }
    }
    const wm = web.filter(o => this.mature(o))
    const R = wm.filter(o => o.status === 'RTO').length, C = wm.filter(o => o.status !== 'RTO' && this.retBy.has(o.id)).length
    const split = wm.length ? { kept: (wm.length - R - C) / wm.length, returned: C / wm.length, rto: R / wm.length } : null
    return { rr, pr, rto, gross, retv, cost, split, orders: L.length }
  }

  // monthly return rate for a predicate group, website, mature orders
  monthly(pred: (o: Order) => boolean, channel: 'All' | Channel = 'Website') {
    const agg: Record<string, [number, number]> = {}
    for (const o of this.D.orders) {
      if (o.status === 'RTO' || !this.mature(o) || (channel !== 'All' && o.channel !== channel) || !pred(o)) continue
      const m = new Date(o.ts).toISOString().slice(0, 7)
      const a = (agg[m] ||= [0, 0]); a[0]++; if (this.retBy.has(o.id)) a[1]++
    }
    return this.D.months.map(m => (agg[m] && agg[m][0] > 50 ? agg[m][1] / agg[m][0] : null))
  }

  heat(f: Filters) {
    const L = this.scoped(f, { channel: false, product: false, colour: false })
    const rows: [Sku, string | null][] = [['COM', 'Black'], ['COM', 'Sage Green'], ['COM', 'Dusty Rose'], ['DAY', null], ['VOY', null], ['SCH', null]]
    const chans: Channel[] = ['Website', 'Amazon', 'Myntra']
    return rows.map(([sk, co]) => ({
      sku: sk, colour: co, label: PRODUCTS[sk].name.replace(' 28L', '').replace(' 20L', '').replace(' 40L', '') + (co ? ' ' + (co === 'Dusty Rose' ? 'Rose' : co.split(' ')[0]) : ''),
      cells: chans.map(ch => { const r = this.rate(L, o => o.channel === ch && o.items[0].sku === sk && (!co || o.items[0].colour === co)); return r.del < 30 ? null : r.rate }),
    }))
  }

  monthShare(m: string, period: number) {
    const y = +m.slice(0, 4), mo = +m.slice(5) - 1
    const a = Date.UTC(y, mo, 1), b = Date.UTC(y, mo + 1, 1)
    const end = Math.min(b, this.TODAY + DAY), lo = Math.max(a, this.TODAY - period * DAY)
    return Math.max(0, end - lo) / (end - a)
  }

  creatives(f: Filters, c: Costs) {
    const per = this.D.orders.filter(o => o.ts > this.TODAY - f.period * DAY && o.channel === 'Website' && (f.product === 'All' || o.items[0].sku === f.product))
    const months = new Set(per.map(o => new Date(o.ts).toISOString().slice(0, 7)))
    const FLAG: Record<string, ['bad' | 'warn' | 'good' | 'n', string]> = {
      C1: ['warn', 'Verify scale'], C2: ['bad', 'Claim > spec'], C3: ['warn', 'Colour grade'], C4: ['good', 'Matches'], C5: ['n', 'No issue'], C6: ['n', 'Mixed'],
    }
    return this.D.creatives.map(cr => {
      const sp = [...months].reduce((x, m) => x + (this.D.spend[cr.id][m] || 0) * this.monthShare(m, f.period), 0)
      const rep = per.filter(o => o.creative === cr.id).reduce((x, o) => x + o.value, 0) * 1.08
      const mt = per.filter(o => o.match && o.match.creative === cr.id && o.status !== 'RTO' && this.mature(o))
      let mv = 0, rv = 0, rc = 0, rn = 0
      const why: Record<string, number> = {}
      for (const o of mt) {
        mv += o.value
        const rs = this.retBy.get(o.id)
        if (rs) { rn++; for (const r of rs) { rv += r.price; rc += this.retCost(r, c).total; const k = REASON_LABEL[r.reason]; why[k] = (why[k] || 0) + 1 } }
      }
      const roas = sp ? rep / sp : 0
      const adj = mv ? roas * (1 - rv / mv) : 0
      const net = mv ? roas * (1 - rv / mv - rc / mv) : 0
      const top = Object.entries(why).sort((a, b) => b[1] - a[1])[0]
      const flag = FLAG[cr.id]
      const decision = flag[0] === 'bad' ? 'Fix claim' : flag[0] === 'warn' ? (net < 1.8 ? 'Cap + reshoot' : 'Reshoot + A/B') : net >= 3 ? 'Scale' : net < 1.8 ? 'Pause' : 'Hold'
      return { cr, spend: sp, roas, matched: mt.length, rr: mt.length ? rn / mt.length : 0, adj, net, top: top ? top[0] : '–', flag, decision }
    }).filter(r => r.spend > 0)
  }

  coverage(f: Filters) {
    const per = this.D.orders.filter(o => o.ts > this.TODAY - f.period * DAY && o.channel === 'Website' && (f.product === 'All' || o.items[0].sku === f.product))
    const n = per.length || 1
    const a = per.filter(o => o.match?.method === 'UTM').length
    const b = per.filter(o => o.match?.method === 'Creator code').length
    const c = per.filter(o => !o.match && (o.utm || o.code)).length
    const s = per.filter(o => !o.match && !o.utm && !o.code && o.survey).length
    return [
      { k: 'Ad-level UTM', v: a / n }, { k: 'Creator code', v: b / n }, { k: 'Channel only', v: c / n }, { k: 'Survey only', v: s / n }, { k: 'No source', v: (n - a - b - c - s) / n },
    ]
  }

  reasons(f: Filters) {
    const R = this.returnsFor(f)
    const count = (arr: Ret[], key: (r: Ret) => string) => { const m: Record<string, number> = {}; arr.forEach(r => { const k = key(r); m[k] = (m[k] || 0) + 1 }); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v, p: v / (arr.length || 1) })) }
    const web = R.filter(r => r.channel === 'Website')
    const T = R.filter(r => r.cls)
    const graded = R.filter(r => r.grade)
    return {
      total: R.length, dropdown: count(web, r => r.dropdown), classified: count(T, r => r.cls as string), withTicket: T.length,
      vague: web.length ? web.filter(r => r.dropdown === "Didn't like the product" || r.dropdown === 'Other').length / web.length : 0,
      gradeA: graded.length ? graded.filter(r => r.grade === 'A').length / graded.length : 0,
    }
  }

  segments(f: Filters) {
    const L = this.scoped(f)
    const rv = (p: (o: Order) => boolean) => { const r = this.rate(L, p); return r.del >= 30 ? r.rate : NaN }
    const pair = (k: string, a: string, pa: (o: Order) => boolean, b: string, pb: (o: Order) => boolean) => ({ k, a, b, va: rv(pa), vb: rv(pb) })
    return [
      pair('Customer', 'First-time', o => !o.repeat, 'Repeat', o => o.repeat),
      pair('Payment', 'COD', o => o.payment === 'COD', 'Prepaid', o => o.payment === 'Prepaid'),
      pair('Price', 'Sale', o => o.sale, 'Regular', o => !o.sale),
      pair('Basket', 'Two colours', o => o.bracket, 'One item', o => !o.bracket),
    ]
  }

  skus(f: Filters) {
    const L = this.scoped(f)
    const R = this.returnsOf(L)
    const keys: [Sku, string | null][] = []
    ;(['COM', 'DAY', 'VOY', 'SCH'] as Sku[]).forEach(k => { if (f.product !== 'All' && f.product !== k) return; (k === 'COM' ? ['Black', 'Sage Green', 'Dusty Rose'] : [null]).forEach(c => keys.push([k, c])) })
    return keys.map(([k, c]) => {
      const r = this.rate(L, o => o.items[0].sku === k && (!c || o.items[0].colour === c))
      const rs = R.filter(x => x.sku === k && (!c || x.colour === c))
      const m: Record<string, number> = {}; rs.filter(x => x.cls).forEach(x => { m[x.cls!] = (m[x.cls!] || 0) + 1 })
      const top = Object.entries(m).sort((a, b) => b[1] - a[1])[0]
      const g = rs.filter(x => x.grade)
      return { sku: k, colour: c, name: PRODUCTS[k].name, del: r.del, ret: r.ret, rate: r.rate, top: top ? top[0] : '–', gradeA: g.length ? g.filter(x => x.grade === 'A').length / g.length : 0 }
    })
  }

  /** Newest first. The predicate is applied BEFORE the slice: filtering a pre-cut
      "newest n" window would search only the freshest returns, which are all at the
      first pipeline stage, so a stage filter would come back empty. */
  latestReturns(f: Filters, n = 40, pred?: (r: Ret) => boolean) {
    const ids = new Set(this.scoped(f).map(o => o.id))
    return this.D.returns.filter(r => ids.has(r.order) && (!pred || pred(r))).sort((a, b) => b.initiated - a.initiated).slice(0, n)
  }

  pipeline(f: Filters, c: Costs) {
    const open = this.D.returns.filter(r => r.stage !== 'Resolved' && (f.channel === 'All' || r.channel === f.channel) && (f.product === 'All' || r.sku === f.product))
    const stages = ['Pickup pending', 'Reverse transit', 'QC pending', 'QC complete'] as const
    const age = (r: Ret) => Math.round((this.TODAY - r.initiated) / DAY)
    const buckets = [['0-3', 0, 3], ['4-7', 4, 7], ['8-11', 8, 11], ['12-15', 12, 15], ['16+', 16, 999]] as const
    const R = this.returnsFor(f)
    const g = R.filter(r => r.grade)
    const resolved = R.filter(r => r.stage === 'Resolved')
    const cShare = g.length ? g.filter(r => r.grade === 'C').length / g.length : 0.12
    const tot = R.reduce((a, r) => { const k = this.retCost(r, c); a.pickup += k.pickup; a.sec += k.sec; return a }, { pickup: 0, sec: 0 })
    const n = R.length || 1
    return {
      open: open.length, commuter: open.filter(r => r.sku === 'COM').length,
      stages: stages.map(s => ({ k: s, v: open.filter(r => r.stage === s).length })),
      ageing: buckets.map(([k, a, b]) => ({ k, v: open.filter(r => age(r) >= a && age(r) <= b).length })),
      grades: (['A', 'B', 'C'] as const).map(k => ({ k, v: g.filter(r => r.grade === k).length })),
      avgDays: resolved.length ? resolved.reduce((x, r) => x + (r.qc - r.initiated) / DAY, 0) / resolved.length : 0,
      unit: { pickup: R.length ? tot.pickup / n : 160, qc: c.qc, fwd: c.fwd, sec: tot.sec / n, cShare },
      returns: R.length,
      queue: open.filter(r => r.stage !== 'Pickup pending').sort((a, b) => a.initiated - b.initiated).slice(0, 8).map(r => ({ r, age: age(r) })),
    }
  }

  baseline(pred: (o: Order) => boolean) {
    const r = this.rate(this.D.orders.filter(o => o.ts > this.TODAY - 90 * DAY), pred); return r.rate
  }

  sources() {
    const web = this.D.orders.filter(o => o.channel === 'Website')
    const T = this.D.tickets
    return [
      { k: 'Shopify orders', v: web.filter(o => o.utm || o.code).length / web.length, note: 'have a source', status: 'Offered' },
      { k: 'Returns sheet', v: 1, note: 'have an order ID', status: 'Offered' },
      { k: 'Freshdesk', v: T.filter(t => t.order).length / T.length, note: 'tickets with order ID', status: 'Offered' },
      { k: 'Returns with a ticket', v: this.D.returns.filter(r => r.ticket).length / this.D.returns.length, note: 'have a real reason', status: 'Offered' },
      { k: 'Meta Ads', v: web.filter(o => o.match).length / web.filter(o => o.source === 'Meta').length, note: 'of Meta orders tied to an ad', status: 'Offered' },
      { k: 'Unicommerce + Shiprocket', v: 0, note: 'stage timestamps', status: 'To request' },
      { k: 'Finance', v: 0, note: 'margin formula', status: 'To request' },
    ]
  }

  findOrder(q: string) {
    const v = q.trim().toUpperCase(); const id = v.startsWith('BR-') ? v : 'BR-' + v
    return this.oById.get(id) || null
  }
  sampleOrder() {
    const r = this.D.returns.find(x => x.ticket && this.tById.get(x.ticket!)?.order && x.reason === 'laptop' && x.stage === 'Resolved')
    return r ? r.order : this.D.orders[0].id
  }
}

let _store: Store | null = null
export const getStore = () => (_store ||= new Store())
