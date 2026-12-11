// ─────────────────────────────────────────────────────────────────────
// Marketing Spend & ROI reports — one per client, as compiled from vendor
// email reports (e.g. The Implant Engine recaps) and the practice's own
// Metrics Scorecard / ROI by Source sheet. These are point-in-time
// snapshots (see `asOf`); the app doesn't track ad spend live yet.
//
// `match` = words used to find the client in the clients table by name.
// Ledger `src`: 'tie' = vendor-reported, 'pt' = practice-tracked, 'ch' = channel ROI.
// ─────────────────────────────────────────────────────────────────────

export const ROI_REPORTS = [
  {
    id: 'burns',
    match: ['burns', 'dream smile'],
    title: 'Dr. Jeffrey Burns',
    practice: 'Dream Smile by Jeffrey S. Burns DDS',
    location: 'New Market, VA',
    asOf: '2026-12-11',
    vendorName: 'The Implant Engine',
    summary: 'Both views show The Implant Engine (Google and Facebook ads) consistently returning well over 10x, while TV is not yet paying back.',
    kpis: [
      { value: '$1.25M', label: '2025 TIE-reported revenue', detail: '$95,282 spend · 13.08x ROI', src: 'tie' },
      { value: '$1.34M', label: '2025 practice-tracked marketing', detail: '$1,338,597 across 52 weeks', src: 'pt' },
      { value: '17.56x', label: '2026 YTD TIE-reported ROI', detail: 'Thru Feb 24 · $258,491 on $14,718', src: 'tie', good: true },
      { value: '16–17x', label: '2026 TIE ROI Mar–Nov (est.)', detail: '$1.216M revenue at $8,500/mo budget', src: 'pt', good: true },
    ],
    roiByPeriod: [
      { label: '2025 full yr', value: 13.08 },
      { label: '2026 YTD (Feb 24)', value: 17.56, highlight: true },
      { label: 'Apr 2026', value: 15.0 },
      { label: 'Sep 2026', value: 12.86 },
      { label: 'Oct 2026', value: 15.0 },
    ],
    revenueCompare: [
      { label: '2025 full year', vendor: 1246.2, practice: 1338.6 },
      { label: '2026 YTD Feb', vendor: 258.5, practice: 216.0 },
      { label: 'Apr 2026 ads', vendor: 132.0, practice: 137.8 },
    ],
    channelsCaption: 'Mar 13 – Nov 20, 2026 (ROI by Source sheet)',
    channels: [
      { name: 'The Implant Engine (PPC)', spend: '$8,500/mo', rev: '~$1,216,000', roi: '~16–17x' },
      { name: 'Radio (iHeartMedia)', spend: '$8,500', rev: '—', roi: '5.9x' },
      { name: 'Website (organic / direct)', spend: '—', rev: '—', roi: '0.94x' },
      { name: 'TV (WRIC + WHSV)', spend: '$65,800', rev: '$35,000', roi: '-0.47x' },
    ],
    channelsNote: 'TIE ROI shown on its $8,500/mo budget (in place since Mar 14, 2026). The sheet’s 22.6x figure assumes $4K–$6K/mo ($51.5K total).',
    spend: [
      { label: 'TIE ads — full year 2025', value: 95282, display: '$95,282', meta: 'TIE-reported · 13.08x ROI', highlight: true },
      { label: 'TV (WRIC + WHSV) — Mar–Nov 2026', value: 65800, display: '$65,800', meta: 'Practice-tracked · $35,000 revenue · -0.47x' },
      { label: 'TIE ads — 2026 YTD (thru Feb 24)', value: 14718, display: '$14,718', meta: 'TIE-reported · 17.56x ROI', highlight: true },
      { label: 'WHSV TV and streaming (monthly rate)', value: 10000, display: '~$10,000/mo', meta: 'Live since Aug 2026' },
      { label: 'iHeart radio — 2026 flights', value: 8340, display: '$8,340', meta: '$5,346 Jul–Sep + $2,994 Black Friday (thru Dec 27)' },
    ],
    ledger: [
      { period: 'Full year 2025', src: 'tie', channel: 'The Implant Engine (PPC)', spend: '$95,282', revenue: '$1,246,225', roi: '13.08x', notes: '2,014 leads (report sent Feb 24, 2026)' },
      { period: '2026 YTD (thru Feb 24)', src: 'tie', channel: 'The Implant Engine (PPC)', spend: '$14,718', revenue: '$258,491', roi: '17.56x', notes: '195 leads' },
      { period: 'April 2026', src: 'tie', channel: 'The Implant Engine (PPC)', spend: 'Not itemized', revenue: '$132,000', roi: '15.0x', notes: '$132K closed from ads; $200K+ practice-wide' },
      { period: 'September 2026', src: 'tie', channel: 'The Implant Engine (PPC)', spend: 'Not itemized', revenue: '—', roi: '12.86x', notes: 'Office open 11 days; includes one $45K case' },
      { period: 'October 2026', src: 'tie', channel: 'The Implant Engine (PPC)', spend: 'Not itemized', revenue: '—', roi: '15.0x', notes: '15:1 ROI cited in Oct 22 recap' },
      { period: 'Full year 2025', src: 'pt', channel: 'Marketing (all weeks)', spend: '$95,282 (TIE)', revenue: '$1,338,597', roi: '14.05x', notes: '1,773 TIE leads; $1,214,730 excl. January' },
      { period: '2026 YTD (thru wk Feb 19)', src: 'pt', channel: 'Marketing', spend: '—', revenue: '$215,991', roi: '—', notes: '231 TIE leads' },
      { period: 'April 2026', src: 'pt', channel: 'FB ads / marketing', spend: '—', revenue: '$137,842', roi: '—', notes: '$172,842 total marketing (incl. $35K TV); $183,089 practice total' },
      { period: 'September 2026', src: 'pt', channel: 'FB ads / radio', spend: '$8,500/mo', revenue: '$98,000', roi: '9.6x–11.5x', notes: '$82,000 FB ads + $16,000 radio' },
      { period: 'October 2026', src: 'pt', channel: 'FB ads', spend: '$8,500/mo', revenue: '$270,315', roi: '—', notes: '$235,315 marketing total (some existing patients also tagged FB); $460,437 practice total' },
      { period: 'Mar 13 – Nov 20, 2026', src: 'ch', channel: 'The Implant Engine (PPC)', spend: '$8,500/mo', revenue: '~$1,216,000', roi: '~16–17x', notes: '22.6x on sheet basis ($51.5K, assumes $4K–$6K/mo)' },
      { period: 'Mar 13 – Nov 20, 2026', src: 'ch', channel: 'Radio (iHeartMedia)', spend: '$8,500', revenue: '—', roi: '5.9x', notes: 'ROI by Source sheet' },
      { period: 'Mar 13 – Nov 20, 2026', src: 'ch', channel: 'Website (organic / direct)', spend: '—', revenue: '—', roi: '0.94x', notes: 'ROI by Source sheet' },
      { period: 'Mar 13 – Nov 20, 2026', src: 'ch', channel: 'TV (WRIC + WHSV)', spend: '$65,800', revenue: '$35,000', roi: '-0.47x', notes: 'ROI by Source sheet' },
    ],
    methodology: 'The Metrics Scorecard tracks leads, consults, closes and revenue, but not ad spend, so practice-tracked ROI is calculated against TIE’s reported spend or its $8,500/mo budget. TIE’s budget moved to $8,500/mo on Mar 14, 2026; on that basis its Mar 13 – Nov 20 ROI is ~16–17x, versus 22.6x in the ROI by Source sheet, which assumes $4K–$6K/mo. TIE’s monthly spend was not itemized in the Apr, Sep and Oct 2026 recaps. Some existing-patient closes are also tagged to Facebook in the scorecard, so FB-tagged revenue can exceed the marketing total in a given month (e.g., Oct 2026). Channel attribution and totals are best reconciled on a consistent $8,500/mo TIE spend basis.',
  },
]

// Find the report for a client row (by name words), or null.
export const reportForClient = (client) => {
  const name = String(client?.name || '').toLowerCase()
  return ROI_REPORTS.find((r) => r.match.some((w) => name.includes(w))) || null
}
