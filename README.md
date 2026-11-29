# Breltz Returns Intelligence

A returns analytics dashboard for a D2C bag brand: why bags come back, which Meta ads still pay once returns are deducted, what a return actually costs, and who is fixing what.

Built as the prototype for the Hawky.ai PM / FDE assignment. All data is synthetic and generated in the browser — there is no backend, no database and no API key.

```bash
npm install && npm run dev    # http://localhost:5173
```

---

## The problem

Breltz Bags sells backpacks across its own website, Amazon and Myntra, at roughly ₹38 cr a year. Returns run at about 20% — well above the 12% the business is planning around — and at a 9% margin, a return does not just lose the sale, it costs money to take back.

The brand could see **that** returns were high. It could not see **why**, or **where to start**. Four problems sat underneath that:

**1. The reason codes lie.** The returns sheet says "size issue" because that is the first option in the dropdown. The support ticket, written in the customer's own words, says the 15.6" laptop sleeve does not fit a 15.6" laptop. Nobody had put those two sources side by side, so the fix kept getting scoped as a sizing-chart problem.

**2. Ad performance is measured before returns.** Meta reports ROAS on orders placed. An ad that drives 3.4x with a 35% return rate is worse than an ad that drives 2.1x with an 8% return rate, but the ads manager will never say so. Budget follows the number Meta shows, which is the wrong number.

**3. The cost of a return is unknown.** Pickup, QC, forward shipping on the replacement, and the write-down on anything that comes back unsellable — these sit in four different places, so the per-return cost is never quoted in a decision.

**4. The data does not join.** Shopify has the order, the returns sheet has the return, Meta has the spend, Freshdesk has the complaint. Only about 40% of orders can be tied back to an ad at all. Any honest view has to state that coverage rather than quietly average over it.

The dashboard exists to answer one question per screen, with the caveat attached to the number rather than buried in a footnote.

## Who it is for

| Tab | The question it answers | Primary user |
| --- | --- | --- |
| **Overview** | Are returns improving, and what do we fix first? | Founder / CEO |
| **Returns** | Why do bags actually come back? | CX lead |
| **Ads** | Which ads still pay after returns? | Growth |
| **Operations** | Where is returned stock, and what does a return cost? | Ops |
| **Actions** | Who is fixing what, by when, from what baseline? | All |
| **Data** | Can I trust this number? | All |

The header filters — period, channel, bag — apply across every tab. Typing an order ID (e.g. `BR-201977`) traces one order end to end: the ad that sourced it, the order, the return, the support ticket, the QC grade and the refund.

## How the metrics are defined

The definitions matter more than the chart types, because most of the disagreement in a returns conversation is really a disagreement about the denominator.

| Metric | Definition | Why this way |
| --- | --- | --- |
| **Customer return rate** | Returns ÷ delivered orders at least **21 days old**, RTO excluded | A return takes time to come back. Counting last week's orders in the denominator makes the rate look better than it is. 21 days is the maturity window (`MATURE_DAYS`). |
| **RTO** | Refused-on-delivery COD orders, tracked separately | An RTO never reached the customer. Mixing it into the return rate conflates a delivery problem with a product problem. |
| **ROAS after returns** | Meta ROAS × (1 − returned value ÷ matched order value) | What the ad earned after the refunds it caused. |
| **Net ROAS** | As above, minus return handling cost | What it earned after it cost money to take the goods back. |
| **Attribution coverage** | Share of orders with a traceable source — about 40% | Ad metrics are computed on **matched orders only** and the match rate is shown next to them, never hidden. |
| **Cost per return** | Pickup + QC + forward shipping + write-down | Write-down applies at grade C; the three cost inputs are adjustable on the Operations tab so the assumptions are visible and arguable. |

Every number is computed in `src/data/store.ts`. The **Data** tab states the join, the source coverage and a metric dictionary in the product itself, so a viewer does not have to read this file to know what they are looking at.

## The data

`src/data/generate.ts` builds roughly **160,000 synthetic orders** (Dec 2025 → 26 Nov 2026) from a fixed seed, so every run produces identical figures. It is calibrated to the assignment's scenario parameters:

- ~₹38 cr revenue
- Website returns 21–22%, Amazon 13–14%, Myntra ~31%
- COD 35% of website orders, 17–18% of those RTO
- ~40% of orders traceable to a source
- 75–80% of Commuter 28L returns come back unused
- ~₹28 L/month Meta spend

**This is generated data, not a real brand's data.** It exists to make the analysis demonstrable. Nothing here was measured; the figures are scenario inputs, and the dashboard labels them as synthetic in the footer and on the Data tab.

### Going live

`generate()` is the only thing that would be replaced. A loader mapping Shopify orders, the returns sheet, Meta ads and Freshdesk exports into the same types — joined on the Shopify order ID — drops into the same interface and the rest of the app is unchanged.

## Architecture

```
src/
├── data/
│   ├── generate.ts     Seeded synthetic dataset (swap this to go live)
│   └── store.ts        Every calculation; the single source of truth for metrics
├── components/
│   ├── Hero.tsx        Header: greeting, headline chips, tabs, filters, order search, account
│   ├── Overlays.tsx    Order journey drawer, how-to-use guide
│   └── ui.tsx          Shared primitives: cards, stats, legends
├── pages/              One file per tab
└── index.css           Design tokens and all styling
```

Deliberate choices:

- **No backend.** The dataset builds in a web worker-free `setTimeout` after first paint, so the hero renders instantly and the ~160k rows do not block the first screen.
- **All metrics in one class.** `Store` is the only place a rate is computed, so two tabs cannot disagree about the same number.
- **Tokens, not hex values.** Colours, spacing and radii are CSS custom properties in `:root`. The palette was checked for colour-blind separation; series are distinguished by more than hue.
- **Six states per screen.** Empty, loading, partial, ideal, dense and error are handled rather than assumed — the skeleton on first load is the one most people see first.

## Stack

React 19 · TypeScript · Vite · Recharts · Motion · Lucide · Inter

## Commands

```bash
npm install
npm run dev        # dev server with hot reload
npm run build      # typecheck, then static site into dist/
npm run preview    # serve the production build locally
npm run lint       # oxlint
```

## Deploy

Import the repo in Vercel and keep the defaults — framework Vite, build `npm run build`, output `dist`. `vercel.json` is included. There are no environment variables to set.

## Known limitations

Stated plainly, because a dashboard that hides its gaps is worse than one that admits them:

- Clicking a heatmap cell filters by bag and channel, but **not** by colour.
- Some axis labels crowd on the bubble chart at tablet widths.
- The latest-returns table skews to "Pickup pending" — those are genuinely the newest returns, but it reads as though nothing progresses.
- **No real user research has been done.** The personas behind the tab design are inferred from the assignment brief, not interviewed. Nothing in this repo should be read as a research finding.
- Responsive behaviour was verified at seven widths in a desktop browser. It has not been tested on a physical phone.
