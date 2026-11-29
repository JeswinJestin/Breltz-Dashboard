# Breltz Returns Intelligence

A returns analytics dashboard for a D2C bag brand: why bags come back, which ads still pay once returns are deducted, what a return actually costs, and who is fixing what.

Built as a prototype for a product assignment. All data is synthetic and generated in the browser — no backend, no database, no API keys.

```bash
npm install && npm run dev    # http://localhost:5173
```

---

## The problem

A ₹38 cr backpack brand selling across its own website, Amazon and Myntra. Revenue grew 40% last year. Contribution margin fell from 22% to 9%. Returns run around 20% against a 12% target, and at that margin a return does not just lose the sale — it costs money to take back.

Four teams each had an explanation, and each was looking at a different stage of the same journey:

- **Growth** optimises on the ad platform's reported ROAS, which counts a purchase the day it happens and never hears about the refund.
- **Ops** suspected a manufacturing defect, until QC showed **75–80% of returns come back unused, grade A**. Nothing is breaking.
- **CX** reads the complaints — laptop fit, size, colour — but they sit in support tickets, disconnected from the return records.
- **The CEO** sees the P&L and cannot reconcile it with a 3.2x ROAS dashboard.

So the real problem is not "returns are high". It is:

> **The brand cannot connect what it promises before a purchase, what it sells, what comes back, and what that costs.** Promise, purchase, outcome and cost live in four systems that do not join, so nobody can say which products, channels or ads actually drive returns — and every meeting runs on gut feel.

That framing is what the product is built against.

## How I approached it

**1. Treated the symptoms as one problem, not four.** The obvious move is a dashboard per stakeholder. That rebuilds the fragmentation that caused this. One product, one data model, one set of filters — each tab answering a different team's question off the same numbers.

**2. Found the join key first.** The returns sheet and the order system share an order ID. That single key is what makes an ad traceable to a refund. Everything else in the design follows from what that join can and cannot support.

**3. Let the data decide the headline.** The grade-A finding is the one that reframes everything: if returns come back unused, this is an expectations problem, not a quality problem — which points at listings and ad creative, not the factory.

**4. Designed for the next action, not the number.** The brief was explicit: *"I don't want another dashboard that just shows us numbers we already have."* So every screen ends in something to do, and the Actions tab carries a baseline drawn from the data and a target.

## Why the dashboard is built this way

The design decisions are where most of the product thinking sits.

**One question per screen, named on the tab.** Overview answers "are returns improving and what do we fix first?"; Ads answers "which ads still pay after returns?" A screen that answers two questions answers neither for the person who opened it.

**RTO is separated from customer returns, everywhere.** The CEO's own 30% figure includes refused-on-delivery COD orders. But a parcel the customer never opened is a delivery problem; a bag sent back after use is a product problem. They need different fixes, so merging them hides both. The target the business actually set — below 12% — applies to customer-initiated returns only, so that is what the Overview tracks.

**Return rate counts only orders 21+ days old.** A return takes time to come back. Counting last week's orders in the denominator flatters the number. Recent orders are excluded until their return window has passed.

**Reported ROAS sits *next to* ROAS-after-returns, not instead of it.** This was the most important call. The platform's number is not wrong — it correctly measures attributed purchase value over spend. It just does not know about refunds. Replacing it would tell Growth their reporting is broken and start an argument; showing both side by side makes the gap itself the insight, and keeps it a shared problem rather than someone's fault.

**Attribution coverage is displayed, never averaged over.** Only ~40% of orders carry a usable source. Ad metrics are computed on matched orders only, and the match rate is shown beside them. A confident creative-level number drawn from 40% coverage is worse than an honest one.

**Cost inputs are sliders, not constants.** Pickup, QC and shipping costs are arguable. Making them adjustable turns "that's not what a return costs us" from an objection into an input, and the assumptions stay visible instead of being buried in a formula.

**A drill-down carries every dimension it was drawn from.** Clicking a heatmap cell moves to Returns filtered by bag, channel *and* colour — the colour is the whole point of splitting Commuter into three rows, so dropping it on the way through would answer a different question from the one that was clicked. The active colour shows as a chip that clears on its own.

**"Latest" stays literally latest.** The newest returns are all at the first pipeline stage, so a recency-ordered table looks like nothing ever progresses. Rather than quietly re-sorting it into something that is no longer "latest", the pipeline mix sits above it — pickup pending through resolved — and doubles as a filter, so the progress is visible and any stage is one click away.

**Every metric has a stated denominator.** Most disagreement in a returns conversation is really a disagreement about what is being divided by what. The Data tab publishes the dictionary inside the product, so a viewer can check a number without reading this file.

### What I deliberately left out

Scope discipline matters more than feature count here:

- **No predictive return scoring.** Not enough labelled data to make it honest.
- **No automatic ad pausing.** The attribution is not clean enough to act on unsupervised.
- **No AI root-cause claims.** Classifying free-text complaints into categories is useful and doable; asserting causation from it is not.

## Metric definitions

| Metric | Definition | Why this way |
| --- | --- | --- |
| **Customer return rate** | Returns ÷ delivered orders 21+ days old, RTO excluded | Immature orders flatter the rate |
| **RTO** | Refused-on-delivery COD orders, tracked separately | A delivery failure is not a product return |
| **ROAS after returns** | Platform ROAS × (1 − returned value ÷ matched order value) | What the ad earned after the refunds it caused |
| **Net ROAS** | As above, minus return handling cost | What it earned after the cost of taking goods back |
| **Attribution coverage** | Share of orders with a traceable source (~40%) | Stated next to every ad metric, never hidden |
| **Cost per return** | Pickup + QC + forward shipping + write-down | Write-down applies at grade C; inputs adjustable |

All calculations live in `src/data/store.ts`, so two tabs cannot disagree about the same number.

## The data

`src/data/generate.ts` builds ~160,000 synthetic orders (Dec 2025 → 26 Nov 2026) from a fixed seed, so every run produces identical figures. Calibrated to the scenario's stated parameters: ~₹38 cr revenue, website returns 21–22%, Amazon 13–14%, Myntra ~31%, COD 35% with 17–18% RTO, ~40% attribution coverage, 75–80% of Commuter returns unused, ~₹28 L/month ad spend.

**This is generated data, not a real brand's.** Nothing here was measured. The figures are scenario inputs, labelled as synthetic in the footer and on the Data tab.

To go live, `generate()` is the only module that changes: a loader mapping real order, returns, ads and support exports into the same types, joined on order ID, drops into the same interface.

## Architecture

```
src/
├── data/
│   ├── generate.ts     Seeded synthetic dataset (swap this to go live)
│   └── store.ts        Every calculation; single source of truth for metrics
├── components/         Header, overlays, shared primitives
├── pages/              One file per tab
└── index.css           Design tokens and styling
```

- **No backend.** The dataset builds after first paint, so the hero renders instantly rather than blocking on 160k rows.
- **Tokens, not hex values.** Colours, spacing and radii are CSS custom properties. Palette checked for colour-blind separation; series never rely on hue alone.
- **Six states per screen.** Empty, loading, partial, ideal, dense and error — the skeleton on first load is the state most people see first.

React 19 · TypeScript · Vite · Recharts · Motion · Lucide

## Commands

```bash
npm run dev        # dev server with hot reload
npm run build      # typecheck, then static site into dist/
npm run preview    # serve the production build
npm run lint       # oxlint
```

Deploys to Vercel with the defaults — framework Vite, output `dist`, no environment variables. `vercel.json` is included.

## Known limitations

- **No user research was done.** The personas behind the tab design are inferred from the brief, not interviewed. Nothing here is a research finding.
- Responsive behaviour was verified at seven widths in a browser, never on a physical device.
