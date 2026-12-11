import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import { NAVY, BG, TEXT, MUTED } from '../lib/theme.js'
import { supabase } from '../lib/supabase.js'
import { aggregate, METRICS, benchClass } from '../lib/metrics.js'
import { activeVendors, abbrOf } from '../lib/vendors.js'
import { isArchived } from '../lib/archive.js'
import { getClientMode } from '../lib/clientMode.js'
import { clientColor } from '../lib/clientColor.js'

// ─────────────────────────────────────────────────────────────────────
// Today — the home screen. Answers "what needs me right now?" in one glance:
//   top    = 4 numbers across every active client (last 7 days)
//   left   = problems flagged (unseen heads-ups, stale vendors, things to review)
//   right  = client health (red / yellow / green) with leads this week
// Read-only: every row links into the client's Client Updates hub to act.
// Heads-up items may carry a `severity` ('urgent' | 'watch' | 'fyi') — set by
// the Grok email intake later; items without one count as 'watch'.
// ─────────────────────────────────────────────────────────────────────

const STATE_ID = 'gmj_main'
const STALE_DAYS = 21 // a linked vendor with no update in this long gets flagged
const QUIET_DAYS = 14 // a client with no metrics entered in this long gets flagged

const SEV = {
  urgent: { label: 'Urgent', bg: '#fcebeb', fg: '#a32d2d', rank: 0 },
  watch: { label: 'Watch', bg: '#faeeda', fg: '#854f0b', rank: 1 },
  fyi: { label: 'FYI', bg: '#f1efe8', fg: '#5f5e5a', rank: 2 },
}
const HEALTH = {
  red: { label: 'At risk', bg: '#fcebeb', fg: '#a32d2d', rank: 0 },
  yellow: { label: 'Watch', bg: '#faeeda', fg: '#854f0b', rank: 1 },
  green: { label: 'On track', bg: '#eaf3de', fg: '#3b6d11', rank: 2 },
}

const isoDay = (d) => d.toISOString().split('T')[0]
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return isoDay(d) }
const daysSince = (dateStr) => { if (!dateStr) return null; const ms = Date.now() - new Date(dateStr.slice(0, 10) + 'T12:00:00').getTime(); return Math.floor(ms / 86400000) }
const money = (n) => (n >= 1000000 ? '$' + (n / 1000000).toFixed(1) + 'M' : n >= 1000 ? '$' + Math.round(n / 1000) + 'k' : '$' + Math.round(n || 0))
const bookingMetric = METRICS.find((m) => m.id === 'booking_rate')

export default function Today() {
  const [clients, setClients] = useState([])
  const [vendors, setVendors] = useState([])
  const [daily, setDaily] = useState({}) // { clientId: { dateKey: data } }
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    ;(async () => {
      const [{ data: cs }, { data: st }, { data: mrows }] = await Promise.all([
        supabase.from('clients').select('id,name,info,status').order('id'),
        supabase.from('app_state').select('data').eq('id', STATE_ID).maybeSingle(),
        supabase.from('metrics_tracker').select('client_id,period,date_key,data').eq('period', 'daily'),
      ])
      if (Array.isArray(cs)) setClients(cs.map((c) => ({ ...c, info: c.info || {} })))
      setVendors(st?.data?.vendors || [])
      if (Array.isArray(mrows)) {
        const by = {}
        mrows.forEach((r) => { by[r.client_id] = by[r.client_id] || {}; by[r.client_id][r.date_key] = r.data || {} })
        setDaily(by)
      }
      setLoaded(true)
    })()
  }, [])

  // Client Mode locks the whole app to one client (screen-share safety).
  const mode = getClientMode()
  const active = clients.filter((c) => !isArchived(c) && (mode == null || c.id === mode))
  const vendorList = activeVendors(vendors)
  const weekStart = daysAgo(7)

  // Per-client rollup: this week's metrics, flagged items, and a health color.
  const rows = active.map((c) => {
    const info = c.info
    const d = daily[c.id] || {}
    const keys = Object.keys(d).sort()
    const week = aggregate(keys.filter((k) => k >= weekStart).map((k) => d[k]))
    const lastEntry = keys[keys.length - 1] || null

    const items = []
    ;(info.headsUp || []).filter((h) => !h.seen).forEach((h) => {
      items.push({ key: 'h' + h.id, sev: SEV[h.severity] ? h.severity : 'watch', text: h.title || h.text || 'Heads up', source: h.vendor || 'Heads up', date: (h.createdAt || '').slice(0, 10) })
    })
    const linkedIds = Array.isArray(info.vendors) ? info.vendors.map((l) => l.vendorId) : info.vendorIds || []
    vendorList.filter((v) => linkedIds.includes(v.id)).forEach((v) => {
      const last = (info.vendorUpdates || []).filter((u) => u.vendorId === v.id).map((u) => u.date).sort().pop()
      const age = daysSince(last)
      if (age == null || age > STALE_DAYS) items.push({ key: 'v' + v.id, sev: 'watch', text: v.name + (age == null ? ' has never sent an update' : ' hasn’t sent an update in ' + age + ' days'), source: abbrOf(v), date: last || '' })
    })
    const toReview = (info.reviewItems || []).filter((r) => !r.done).length
    if (toReview) items.push({ key: 'r', sev: 'fyi', text: toReview + ' item' + (toReview > 1 ? 's' : '') + ' to review', source: 'To review', date: '' })
    const quiet = daysSince(lastEntry)
    if (quiet == null || quiet > QUIET_DAYS) items.push({ key: 'm', sev: 'watch', text: quiet == null ? 'No metrics entered yet' : 'No metrics entered in ' + quiet + ' days', source: 'Metrics', date: lastEntry || '' })

    const bookingBad = week.leads && benchClass(bookingMetric, week.booking_rate) === 'bad'
    const health = items.some((i) => i.sev === 'urgent') || bookingBad ? 'red' : items.some((i) => i.sev === 'watch') ? 'yellow' : 'green'
    return { c, week, items, health, bookingBad }
  })

  const totals = rows.reduce((t, r) => ({
    leads: t.leads + (r.week.leads || 0),
    consults: t.consults + (r.week.consults_scheduled || 0),
    closed: t.closed + (r.week.patients_closed || 0),
    revenue: t.revenue + (r.week.closed_value || 0),
  }), { leads: 0, consults: 0, closed: 0, revenue: 0 })

  const problems = rows
    .flatMap((r) => r.items.map((i) => ({ ...i, client: r.c })))
    .sort((a, b) => SEV[a.sev].rank - SEV[b.sev].rank || (b.date || '').localeCompare(a.date || ''))
  const health = [...rows].sort((a, b) => HEALTH[a.health].rank - HEALTH[b.health].rank || a.c.name.localeCompare(b.c.name))
  const urgentCount = problems.filter((p) => p.sev === 'urgent').length

  return (
    <div style={{ minHeight: '100vh', background: BG }}>
      <Header sub="Today" />
      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '22px 22px 40px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, marginBottom: 18 }}>
          <Kpi label="Leads · last 7 days" value={totals.leads} />
          <Kpi label="Consults booked" value={totals.consults} />
          <Kpi label="Cases closed" value={totals.closed} sub={totals.revenue ? money(totals.revenue) + ' closed' : null} />
          <Kpi label="Problems open" value={problems.filter((p) => p.sev !== 'fyi').length} sub={urgentCount ? urgentCount + ' urgent' : null} alert={urgentCount > 0} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 16, alignItems: 'start' }}>
          <Card title="Needs attention" count={problems.length} style={{ gridColumn: 'span 2' }}>
            {!loaded && <Empty>Loading…</Empty>}
            {loaded && problems.length === 0 && <Empty>Nothing flagged. Every client is caught up.</Empty>}
            {problems.map((p) => (
              <Link key={p.client.id + p.key} to={'/vendor-hub?client=' + p.client.id} style={rowStyle}>
                <Pill s={SEV[p.sev]} />
                <Dot c={p.client} />
                <span style={{ fontSize: 13, color: TEXT, fontWeight: 600, whiteSpace: 'nowrap' }}>{p.client.name}</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.text}</span>
                <span style={{ fontSize: 11.5, color: MUTED, whiteSpace: 'nowrap' }}>{p.source}</span>
              </Link>
            ))}
          </Card>

          <Card title="Client health" count={health.length}>
            {loaded && health.length === 0 && <Empty>No active clients.</Empty>}
            {health.map((r) => (
              <Link key={r.c.id} to={'/vendor-hub?client=' + r.c.id} style={rowStyle}>
                <Dot c={r.c} />
                <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.c.name}</span>
                <span style={{ fontSize: 11.5, color: MUTED, whiteSpace: 'nowrap' }} title={r.bookingBad ? 'Booking rate below benchmark' : undefined}>{r.week.leads || 0} leads{r.bookingBad ? ' · low booking' : ''}</span>
                <Pill s={HEALTH[r.health]} />
              </Link>
            ))}
          </Card>
        </div>

        <p style={{ fontSize: 11.5, color: MUTED, marginTop: 16 }}>
          Marketing ROI and cost per lead will show here once ad spend is tracked per vendor. Click any row to open that client’s updates.
        </p>
      </div>
    </div>
  )
}

const rowStyle = { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 2px', borderTop: '0.5px solid rgba(0,0,0,0.07)', textDecoration: 'none' }

function Kpi({ label, value, sub, alert }) {
  return (
    <div style={{ background: '#fff', border: '0.5px solid rgba(0,0,0,0.1)', borderRadius: 12, padding: '14px 16px' }}>
      <div style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 24, fontWeight: 600, color: alert ? '#a32d2d' : NAVY }}>{value}</span>
        {sub && <span style={{ fontSize: 12, color: alert ? '#a32d2d' : MUTED }}>{sub}</span>}
      </div>
    </div>
  )
}

function Card({ title, count, children, style }) {
  return (
    <div style={{ background: '#fff', border: '0.5px solid rgba(0,0,0,0.1)', borderRadius: 14, padding: '14px 18px 8px', minWidth: 0, ...style }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 14.5, fontWeight: 600, color: TEXT }}>{title}</span>
        {count > 0 && <span style={{ fontSize: 11, color: MUTED, background: '#f1efe8', borderRadius: 999, padding: '1px 8px' }}>{count}</span>}
      </div>
      {children}
    </div>
  )
}

const Pill = ({ s }) => <span style={{ fontSize: 11, fontWeight: 600, background: s.bg, color: s.fg, borderRadius: 6, padding: '2px 8px', whiteSpace: 'nowrap', flexShrink: 0 }}>{s.label}</span>
const Dot = ({ c }) => <span style={{ width: 8, height: 8, borderRadius: '50%', background: clientColor(c), flexShrink: 0 }} />
const Empty = ({ children }) => <div style={{ fontSize: 12.5, color: MUTED, fontStyle: 'italic', padding: '8px 0 10px' }}>{children}</div>
