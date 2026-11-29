import { Fragment, useMemo } from 'react'
import { ArrowRight, Database, FileBarChart, GitBranch, ShieldCheck } from 'lucide-react'
import type { Store } from '../data/store'
import { int, pct } from '../lib/format'
import { Badge, C, Card, PageTitle } from '../components/ui'

const MODEL: [string, string[]][] = [
  ['ORDER', ['order_id · key', 'customer_id', 'channel, payment', '<em>order_seq</em>', 'discount_code, utm_*', 'survey_answer']],
  ['ORDER_ITEM', ['order_id', 'sku, colour, price', '<em>item_id</em>']],
  ['RETURN', ['return_id', '<em>item_id</em>', 'dropdown_reason', '<em>structured_reason</em>', 'stage timestamps']],
  ['QC_RECORD', ['return_id', 'grade A / B / C', 'disposition']],
  ['ATTRIBUTION', ['order_id', 'method: UTM / code / survey', 'creative_id', 'confidence']],
  ['CREATIVE', ['creative_id', 'sku, colour shown', 'creator, claim', '<em>live_from / to</em>']],
  ['SUPPORT_TICKET', ['ticket_id, <em>order_id</em>', 'raw text', 'class + confidence']],
  ['LISTING', ['channel, sku', 'title, photo version', '<em>changed_at</em>']],
]
const DICT = [
  ['Customer return rate', 'Returned ÷ delivered, orders 21+ days old', 'Excludes RTO'],
  ['RTO rate', 'COD undelivered ÷ COD shipped', 'Never mixed with returns'],
  ['Meta ROAS', 'Meta purchase value ÷ spend', '7-day click, 1-day view'],
  ['ROAS after returns', 'Meta ROAS × (1 − returned share − return-cost share)', 'Matched orders only'],
  ['Cost per return', 'Pickup + QC/repack + lost forward shipping + seconds loss', 'Two inputs are assumptions'],
  ['Contribution margin', 'Finance formula', '9% from the call until shared'],
]

export default function Data({ store }: { store: Store }) {
  const src = useMemo(() => store.sources(), [store])
  const flow = [
    { k: 'Orders', v: store.D.orders.length }, { k: 'Delivered', v: store.D.orders.filter(o => o.status !== 'RTO').length },
    { k: 'Returns', v: store.D.returns.length }, { k: 'QC graded', v: store.D.returns.filter(r => r.grade).length }, { k: 'With a ticket', v: store.D.tickets.length },
  ]
  return (
    <>
      <PageTitle title="Data & definitions" sub="Where every number comes from and how far to trust it." />
      <Card icon={<GitBranch size={14} />} title="How the data joins" aside="12 months · synthetic sample">
        <div className="flow">
          {flow.map((x, i) => (
            <Fragment key={x.k}>
              <div className="inset" style={{ flex: '1 1 120px', textAlign: 'center' }}>
                <div className="num" style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-0.03em' }}>{int(x.v)}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{x.k}</div>
              </div>
              {i < flow.length - 1 && <ArrowRight className="flow-arrow" size={16} color="#a7adb5" />}
            </Fragment>
          ))}
        </div>
        <div className="legend" style={{ marginTop: 12 }}><span>Joined on Shopify order ID</span><span>Calibrated to the call: ₹38 cr · 21-22% web · 31% Myntra · 13-14% Amazon · 17-18% RTO</span></div>
      </Card>

      <div className="grid g2 mt">
        <Card icon={<Database size={14} />} title="Source coverage">
          <div style={{ display: 'grid', gap: 12 }}>
            {src.map(s => (
              <div key={s.k} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,10em) minmax(0,1fr) auto', gap: 10, alignItems: 'center', fontSize: 13 }}>
                <span>{s.k}</span>
                <div style={{ height: 10, borderRadius: 5, background: 'var(--inset)', overflow: 'hidden' }} title={s.note}><b style={{ display: 'block', height: '100%', width: `${s.v * 100}%`, background: s.v > 0.8 ? C.lime : s.v > 0.3 ? C.purple : C.coral, borderRadius: 5 }} /></div>
                {s.status === 'Offered' ? <b className="num">{pct(s.v, 0)}</b> : <Badge tone="amber">Request</Badge>}
              </div>
            ))}
          </div>
          <div className="legend" style={{ marginTop: 12 }}><span>Bar = share of records that can be joined</span></div>
        </Card>
        <Card icon={<ShieldCheck size={14} />} title="Trust labels" delay={0.05}>
          <div style={{ display: 'grid', gap: 10 }}>
            <div className="claim"><span className="ic" style={{ background: '#efebff', color: C.purple }}>1</span><div><b>From the call</b><p>Stated on 26 Nov, with timestamp</p></div></div>
            <div className="claim"><span className="ic" style={{ background: '#fbf2df', color: C.amber }}>2</span><div><b>Derived</b><p>Calculated, formula shown below</p></div></div>
            <div className="claim"><span className="ic" style={{ background: '#eef5dc', color: '#4f6b14' }}>3</span><div><b>Synthetic</b><p>Demo records, replaced in the pilot</p></div></div>
          </div>
          <div className="row" style={{ marginTop: 14 }}>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>Not in v1:</span>
            <Badge>Auto-pausing ads</Badge><Badge>Return prediction</Badge><Badge>Agency workflow tool</Badge><Badge>Automated WhatsApp</Badge>
          </div>
        </Card>
      </div>

      <Card className="mt" icon={<FileBarChart size={14} />} title="Metric dictionary">
        <div className="grid g3" style={{ gap: 10 }}>
          {DICT.map(([k, d, c]) => <div key={k} className="inset"><b style={{ fontSize: 13.5 }}>{k}</b><div style={{ fontSize: 12.5, marginTop: 4 }}>{d}</div><div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{c}</div></div>)}
        </div>
      </Card>

      <Card className="mt" icon={<GitBranch size={14} />} title="Data model" aside={<span><em style={{ color: C.purple, fontStyle: 'normal', fontWeight: 600 }}>Purple</em> = not captured today</span>}>
        <div className="model">
          {MODEL.map(([n, f]) => <div className="ent" key={n}><b>{n}</b><div dangerouslySetInnerHTML={{ __html: f.join('<br>') }} /></div>)}
        </div>
      </Card>
    </>
  )
}
