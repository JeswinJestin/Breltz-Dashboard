// Seeded synthetic dataset, calibrated to the figures stated on the 26 Nov 2026 discovery call.
// Same seed every load, so every screen and every viewer sees the same numbers.

export type Channel = 'Website' | 'Amazon' | 'Myntra'
export type Sku = 'COM' | 'DAY' | 'VOY' | 'SCH'
export type Reason = 'laptop' | 'smaller' | 'colour' | 'bracket' | 'listing' | 'damaged' | 'quality' | 'changed' | 'other'
export type Stage = 'Pickup pending' | 'Reverse transit' | 'QC pending' | 'QC complete' | 'Resolved'
export type Grade = 'A' | 'B' | 'C'

export interface Item { sku: Sku; colour: string; price: number }
export interface Match { creative: string; method: 'UTM' | 'Creator code'; conf: 'High' | 'Medium' }
export interface Order {
  id: string; ts: number; channel: Channel; source: string | null; creative: string | null; match: Match | null
  utm: { source: string; content: string | null } | null; survey: string | null; code: string | null
  cust: string; repeat: boolean; payment: 'COD' | 'Prepaid' | 'Marketplace'; items: Item[]; version: string
  sale: boolean; bracket: boolean; status: 'Delivered' | 'RTO' | 'Returned' | 'Partly returned'; value: number; delivered?: number
}
export interface Ret {
  id: string; order: string; item: number; sku: Sku; colour: string; channel: Channel; price: number; reason: Reason
  initiated: number; dropdown: string; pickup: number; received: number; qc: number; restocked: number
  stage: Stage; grade?: Grade; pickupCost: number; ticket?: string; cls?: string
}
export interface Ticket { id: string; order: string | null; ret: string; text: string; cls: string; conf: 'High' | 'Medium' | 'Low'; ts: number }
export interface Creative {
  id: string; name: string; short: string; creator: string | null; code: string | null; product: Sku | null; colour: string | null
  from: number; claim: string; fx: number; reason: Reason | null; w: number; format: string
}
export interface Dataset {
  orders: Order[]; returns: Ret[]; tickets: Ticket[]; creatives: Creative[]
  spend: Record<string, Record<string, number>>; months: string[]; START: number; TODAY: number; V2: number
}

export const PRODUCTS: Record<Sku, { name: string; price: number; colours: string[]; cw: number[] }> = {
  COM: { name: 'Commuter 28L', price: 2799, colours: ['Black', 'Sage Green', 'Dusty Rose'], cw: [55, 25, 20] },
  DAY: { name: 'Daypack 20L', price: 1999, colours: ['Black', 'Navy'], cw: [60, 40] },
  VOY: { name: 'Voyager 40L', price: 3499, colours: ['Black', 'Olive'], cw: [70, 30] },
  SCH: { name: 'School Bag', price: 1599, colours: ['Navy', 'Red'], cw: [60, 40] },
}

export const REASON_LABEL: Record<Reason, string> = {
  laptop: 'Laptop fit', smaller: 'Smaller than expected', colour: 'Colour mismatch', bracket: 'Multi-colour trial',
  listing: 'Not as listed', damaged: 'Damaged in transit', quality: 'Quality', changed: 'Changed mind', other: 'Unclear',
}

export function generate(): Dataset {
  let s = 20261126
  const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  function pick<T>(arr: T[], w: number[]): T { let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r < 0) return arr[i] } return arr[arr.length - 1] }
  const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1))
  const DAY = 864e5, START = Date.UTC(2025, 11, 1), TODAY = Date.UTC(2026, 10, 26), V2 = Date.UTC(2026, 1, 15)
  const d = (y: number, m: number, dd: number) => Date.UTC(y, m - 1, dd)
  const SALES = [[d(2026, 1, 20), d(2026, 1, 27)], [d(2026, 8, 8), d(2026, 8, 16)], [d(2026, 10, 15), d(2026, 11, 8)]]
  const inSale = (t: number) => SALES.some(([a, b]) => t >= a && t <= b)

  const creatives: Creative[] = [
    { id: 'C1', name: 'Riya, "what\'s in my bag" UGC', short: 'Riya UGC', creator: 'Riya', code: 'RIYA15', product: 'COM', colour: 'Black', from: d(2026, 4, 1), claim: 'Petite creator, wide lens, laptop possibly 13"', fx: 0.10, reason: 'smaller', w: 16, format: 'UGC video' },
    { id: 'C2', name: 'Carousel, "Fits up to 16-inch laptops"', short: '16" carousel', creator: null, code: null, product: 'COM', colour: null, from: d(2026, 3, 10), claim: '"Fits up to 16-inch laptops" (spec 15.6")', fx: 0.14, reason: 'laptop', w: 13, format: 'Carousel' },
    { id: 'C3', name: 'Ananya, Dusty Rose sunset reel', short: 'Ananya reel', creator: 'Ananya', code: 'ANANYA15', product: 'COM', colour: 'Dusty Rose', from: d(2026, 5, 5), claim: 'Warm sunset grade, Goa', fx: 0.12, reason: 'colour', w: 5, format: 'Partnership reel' },
    { id: 'C4', name: 'Studio catalogue static', short: 'Studio static', creator: null, code: null, product: 'COM', colour: null, from: START, claim: 'Colour-accurate studio photos', fx: -0.06, reason: null, w: 8, format: 'Static' },
    { id: 'C5', name: 'Voyager travel video', short: 'Voyager video', creator: null, code: null, product: 'VOY', colour: null, from: START, claim: 'Packing demo, 40L', fx: 0.02, reason: 'smaller', w: 8, format: 'Video' },
    { id: 'C6', name: 'Advantage+ catalogue (mixed)', short: 'Advantage+ mix', creator: null, code: null, product: null, colour: null, from: START, claim: 'Dynamic catalogue', fx: 0, reason: null, w: 50, format: 'Catalogue' },
  ]

  const orders: Order[] = [], returns: Ret[] = [], tickets: Ticket[] = []
  let oid = 48000, rid = 9000, tid = 1000
  const custPool: string[] = []
  const DD: Record<Reason, [string, number][]> = {
    laptop: [['Size issue', 35], ["Didn't like the product", 55], ['Other', 10]], smaller: [['Size issue', 40], ["Didn't like the product", 60]],
    colour: [["Didn't like the product", 70], ['Other', 30]], bracket: [["Didn't like the product", 85], ['Other', 15]],
    listing: [['Size issue', 35], ["Didn't like the product", 45], ['Other', 20]], damaged: [['Received damaged', 92], ['Other', 8]],
    quality: [["Didn't like the product", 55], ['Other', 45]], changed: [["Didn't like the product", 90], ['Other', 10]],
    other: [["Didn't like the product", 50], ['Other', 35], ['Wrong item received', 15]],
  }
  const TXT: Record<Reason, string[]> = {
    laptop: ['My 16 inch laptop barely fits, the zip is straining', 'The ad said 16 inch laptops fit. Mine does not close properly', 'Laptop does not fit properly in the bag'],
    smaller: ["It's smaller than I expected", 'It looked bigger in the video', "I saw the girl put her laptop and lunch box and everything, mine doesn't fit like that"],
    colour: ['Colour looks different from the pictures', 'The green looks more grey than green', 'The rose colour is more brown in person'],
    bracket: ['Ordered two colours to compare, keeping the black one', 'Keeping one, returning the other colour'],
    listing: ['This is not the bag in the photos, where is the laptop sleeve?', 'Listing says 30 litres, this is smaller'],
    damaged: ['Bag arrived with a torn corner', 'Package was damaged, bag has a mark'],
    quality: ['Stitching came loose on the strap', 'The zip feels rough'],
    changed: ["Don't need it anymore", 'Found something else'], other: ['Not what I wanted', 'Please arrange pickup'],
  }

  for (let t = START; t <= TODAY; t += DAY) {
    const monthsIn = (t - START) / (30 * DAY)
    let n = 320 * Math.pow(1.03, monthsIn)
    if (inSale(t)) n *= 1.9
    const m0 = new Date(t).getUTCMonth(); if (m0 === 9 || m0 === 10) n *= 1.15
    n = Math.round(n * (0.9 + rnd() * 0.2))
    for (let k = 0; k < n; k++) {
      const ts = t + Math.floor(rnd() * DAY)
      const channel = pick<Channel>(['Website', 'Amazon', 'Myntra'], [60, 27, 13])
      let source: string | null = null, cr: Creative | null = null
      if (channel === 'Website') source = pick(['Meta', 'Google', 'WhatsApp', 'Influencer organic', 'Direct'], [40, 25, 13, 10, 12])
      if (source === 'Meta') { const live = creatives.filter(c => c.from <= ts); cr = pick(live, live.map(c => c.w)) }
      let pkey: Sku
      if (cr && cr.product) pkey = cr.product
      else if (source === 'WhatsApp') pkey = pick<Sku>(['COM', 'DAY', 'VOY', 'SCH'], [25, 20, 10, 45])
      else pkey = pick<Sku>(['COM', 'DAY', 'VOY', 'SCH'], channel === 'Website' ? [18, 40, 26, 16] : [45, 30, 15, 10])
      const P = PRODUCTS[pkey]
      const colour = cr && cr.colour ? cr.colour : pick(P.colours, P.cw)
      const version = pkey === 'COM' ? (ts < V2 ? 'v1 (Commuter 30)' : 'v2 (Commuter 28L)') : ''
      let repeat = false, cust: string
      const repeatP = source === 'WhatsApp' ? 0.75 : pkey === 'SCH' ? 0.6 : 0.18
      if (custPool.length > 200 && rnd() < repeatP) { cust = custPool[Math.floor(rnd() * custPool.length)]; repeat = true }
      else { cust = 'CU' + (100000 + custPool.length); custPool.push(cust) }
      const payment = channel === 'Website' ? (rnd() < (source === 'WhatsApp' ? 0.7 : 0.32) ? 'COD' : 'Prepaid') : 'Marketplace'
      const sale = inSale(ts)
      let code: string | null = null
      if (cr && cr.code && rnd() < 0.6) code = cr.code
      if (source === 'Influencer organic' && rnd() < 0.7) code = pick(['RIYA15', 'ANANYA15', 'MEHAK15', 'DEV15'], [25, 20, 30, 25])
      const disc = code ? (sale ? 0.2 : 0.15) : sale ? 0.1 : 0
      const items: Item[] = [{ sku: pkey, colour, price: Math.round(P.price * (1 - disc)) }]
      let bracket = false
      if (pkey === 'COM' && channel === 'Website' && payment === 'Prepaid' && sale && rnd() < 0.11) {
        const other = P.colours.filter(c => c !== colour); items.push({ sku: pkey, colour: other[Math.floor(rnd() * other.length)], price: items[0].price }); bracket = true
      }
      let utm: Order['utm'] = null, survey: string | null = null, match: Match | null = null
      if (source === 'Meta' && cr && rnd() < 0.35) utm = { source: 'instagram', content: cr.id }
      if (source === 'Google' && rnd() < 0.7) utm = { source: 'google', content: null }
      if (channel === 'Website' && rnd() < 0.6) {
        survey = source === 'Meta' ? pick(['Instagram', 'Influencer', 'Facebook', 'Other'], [55, 25, 12, 8])
          : source === 'Google' ? pick(['Google', 'YouTube', 'Other'], [70, 10, 20])
          : source === 'Influencer organic' ? pick(['Influencer', 'Instagram'], [60, 40])
          : source === 'WhatsApp' ? pick(['Friend or family', 'Other', 'Instagram'], [50, 30, 20])
          : pick(['Friend or family', 'Other', 'Google'], [40, 40, 20])
      }
      if (utm && utm.content) match = { creative: utm.content, method: 'UTM', conf: 'High' }
      else if (code && cr) match = { creative: cr.id, method: 'Creator code', conf: 'Medium' }
      const o: Order = { id: 'BR-' + oid++, ts, channel, source, creative: cr ? cr.id : null, match, utm, survey, code, cust, repeat, payment, items, version, sale, bracket, status: 'Delivered', value: items.reduce((a, b) => a + b.price, 0) }
      if (payment === 'COD' && rnd() < 0.175) { o.status = 'RTO'; orders.push(o); continue }
      const delivered = ts + ri(2, 5) * DAY; o.delivered = delivered
      o.items.forEach((it, ix) => {
        let p = channel === 'Website' ? 0.21 : channel === 'Amazon' ? 0.135 : 0.26
        let why: Reason[] = []
        if (pkey === 'COM' && ts >= V2) { p += channel === 'Amazon' ? 0.03 : 0.035; why.push('laptop', 'smaller') }
        if (it.colour === 'Sage Green' || it.colour === 'Dusty Rose') { p += 0.07; why.push('colour') }
        if (pkey === 'VOY') { p += 0.05; why.push('smaller') }
        if (pkey === 'SCH') p = 0.025
        if (pkey === 'DAY') p -= 0.02
        if (cr && ts >= cr.from && cr.fx) { p += cr.fx; if (cr.reason) why.push(cr.reason, cr.reason) }
        if (channel === 'Myntra' && pkey === 'COM' && ts >= V2) { p += 0.16; why.push('listing', 'listing') }
        if (repeat) p -= 0.08
        if (payment === 'COD') p -= 0.02
        if (bracket) { p = ix === 1 ? 0.62 : 0.12; if (ix === 1) why = ['bracket'] }
        p = Math.max(0.015, Math.min(0.85, p))
        if (rnd() < p) {
          let r: Reason = why.length ? why[Math.floor(rnd() * why.length)] : pick<Reason>(['changed', 'smaller', 'quality', 'other'], [40, 25, 15, 20])
          if (rnd() < 0.045) r = 'damaged'
          const init = delivered + ri(2, 12) * DAY
          if (init > TODAY) return
          const dd = DD[r]
          const dropdown = channel === 'Website' ? pick(dd.map(x => x[0]), dd.map(x => x[1]))
            : channel === 'Myntra' ? (r === 'colour' || r === 'listing' ? 'Not as described' : r === 'damaged' || r === 'quality' ? 'Quality' : 'Size/fit') : 'Amazon reason code'
          const pickup = init + ri(1, 3) * DAY, received = pickup + ri(8, 10) * DAY, qc = received + ri(1, 6) * DAY, restocked = qc + DAY
          const stage: Stage = TODAY < pickup ? 'Pickup pending' : TODAY < received ? 'Reverse transit' : TODAY < qc ? 'QC pending' : TODAY < restocked ? 'QC complete' : 'Resolved'
          const R: Ret = { id: 'RT-' + rid++, order: o.id, item: ix, sku: it.sku, colour: it.colour, channel, price: it.price, reason: r, initiated: init, dropdown, pickup, received, qc, restocked, stage, pickupCost: ri(140, 180) }
          if (stage === 'Resolved' || stage === 'QC complete') R.grade = r === 'damaged' ? 'C' : r === 'quality' ? (rnd() < 0.4 ? 'B' : 'C') : pick<Grade>(['A', 'B', 'C'], [82, 12, 6])
          returns.push(R)
          o.status = o.items.length > 1 ? 'Partly returned' : 'Returned'
          if (rnd() < 0.36) {
            const txt = TXT[r]
            const cls = r === 'other' ? 'Needs review' : REASON_LABEL[r]
            const T: Ticket = { id: 'FD-' + tid++, order: rnd() < 0.55 ? o.id : null, ret: R.id, text: txt[Math.floor(rnd() * txt.length)], cls, conf: r === 'other' ? 'Low' : rnd() < 0.8 ? 'High' : 'Medium', ts: init - ri(0, 2) * DAY }
            tickets.push(T); R.ticket = T.id; R.cls = T.cls
          }
        }
      })
      orders.push(o)
    }
  }
  const months: string[] = []
  for (let m = 0; m < 12; m++) months.push(new Date(Date.UTC(2025, 11 + m, 1)).toISOString().slice(0, 7))
  const meta: Record<string, Record<string, number>> = {}
  orders.forEach(o => { if (o.creative) { const m = new Date(o.ts).toISOString().slice(0, 7); (meta[o.creative] ||= {}); meta[o.creative][m] = (meta[o.creative][m] || 0) + o.value } })
  const targetRoas: Record<string, number> = { C1: 5.0, C2: 4.5, C3: 3.7, C4: 2.6, C5: 3.0, C6: 3.0 }
  const spend: Record<string, Record<string, number>> = {}
  creatives.forEach(c => { spend[c.id] = {}; months.forEach(m => { const v = (meta[c.id] || {})[m] || 0; spend[c.id][m] = Math.round((v * 1.08) / targetRoas[c.id] * (0.93 + rnd() * 0.14)) }) })
  return { orders, returns, tickets, creatives, spend, months, START, TODAY, V2 }
}
