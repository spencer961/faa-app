import { useState, useEffect } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import { NAVY, BG, TEXT, MUTED, HBTN } from '../lib/theme.js'
import { supabase } from '../lib/supabase.js'
import { getClientMode } from '../lib/clientMode.js'
import { isArchived } from '../lib/archive.js'
import { clientColor } from '../lib/clientColor.js'
import { reportForClient, loadReport, shareUrl } from '../lib/roiReports.js'

// ─────────────────────────────────────────────────────────────────────
// Spend & ROI — a client dashboard. /roi lists every active client as a
// card; clicking one opens /roi/:clientId with that client's marketing spend
// results: $ back per $1 of marketing beside a ranked per-channel breakdown
// (the same view as the client's share page). Reports come from
// lib/roiReports.js (point-in-time snapshots), matched to clients by name;
// clients without one show an empty state for now. Respects Client Mode:
// when the app is locked to one client, /roi goes straight to that client
// and other clients' pages are blocked.
// ─────────────────────────────────────────────────────────────────────

const fmtDate = (d) => { try { return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) } catch { return d } }

function useClients() {
  const [clients, setClients] = useState(null)
  useEffect(() => {
    supabase.from('clients').select('id,name,doctor,info').order('id').then(({ data }) => setClients((data || []).map((c) => ({ ...c, info: c.info || {} }))))
  }, [])
  return clients
}

export default function SpendRoi() {
  const { clientId } = useParams()
  const mode = getClientMode()
  if (mode != null && String(clientId || '') !== String(mode)) return <Navigate to={'/roi/' + mode} replace />
  return clientId ? <ClientRoi id={parseInt(clientId)} /> : <ClientList />
}

// Fetch a client's report data by token. { loading, data }.
function useReport(token) {
  const [state, setState] = useState({ loading: !!token, data: null })
  useEffect(() => {
    if (!token) { setState({ loading: false, data: null }); return }
    let live = true
    setState({ loading: true, data: null })
    loadReport(token).then((data) => { if (live) setState({ loading: false, data }) })
    return () => { live = false }
  }, [token])
  return state
}

function ClientList() {
  const clients = useClients()
  const active = (clients || []).filter((c) => !isArchived(c))
  const withReport = active.filter((c) => reportForClient(c)).length
  return (
    <div style={{ minHeight: '100vh', background: BG }}>
      <Header sub="Spend & ROI" />
      <div style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 22px 48px' }}>
        <p style={{ fontSize: 13, color: MUTED, margin: '0 0 14px' }}>
          {clients == null ? 'Loading…' : active.length + ' clients · ' + withReport + ' with a report. Click a client to open its marketing spend and ROI.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 14 }}>
          {active.map((c) => <ClientCard key={c.id} c={c} />)}
        </div>
      </div>
    </div>
  )
}

function ClientCard({ c }) {
  const entry = reportForClient(c)
  const { loading, data: r } = useReport(entry?.token)
  const t = r ? totals(r) : null
  return (
    <Link to={'/roi/' + c.id} style={{ ...card, padding: '16px 18px', textDecoration: 'none', display: 'block', borderTop: '3px solid ' + clientColor(c) }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: NAVY, marginBottom: 2 }}>{c.name}</div>
      <div style={{ fontSize: 12, color: MUTED, minHeight: 16 }}>{c.doctor || ''}</div>
      {r ? (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: NAVY, lineHeight: 1.2 }}>${t.ret.toFixed(2)}</div>
          <div style={{ fontSize: 12, color: TEXT }}>back per $1 of marketing · {r.period}</div>
          <div style={{ fontSize: 11.5, color: MUTED, marginTop: 8 }}>Report as of {fmtDate(r.asOf)}</div>
        </div>
      ) : (
        <div style={{ marginTop: 12, fontSize: 12.5, color: MUTED, fontStyle: 'italic' }}>{loading ? 'Loading…' : 'No report yet'}</div>
      )}
    </Link>
  )
}

function ClientRoi({ id }) {
  const clients = useClients()
  const [copied, setCopied] = useState(false)
  const mode = getClientMode()
  const c = (clients || []).find((x) => x.id === id)
  const entry = c ? reportForClient(c) : null
  const { loading, data: r } = useReport(entry?.token)
  const back = mode == null ? <Link to="/roi" style={{ fontSize: 13, color: NAVY, textDecoration: 'none', whiteSpace: 'nowrap' }}>← All clients</Link> : null
  const copy = async () => {
    const url = shareUrl(entry.token)
    try { await navigator.clipboard.writeText(url) } catch { window.prompt('Copy this link:', url); return }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }
  const shareBtn = r && mode == null ? (
    <>
      <a href={shareUrl(entry.token)} target="_blank" rel="noreferrer" style={{ ...HBTN, textDecoration: 'none' }}>Preview client view</a>
      <button onClick={copy} style={HBTN}>{copied ? 'Link copied' : 'Copy share link'}</button>
    </>
  ) : null
  return (
    <div style={{ minHeight: '100vh', background: BG }}>
      <Header sub={c ? c.name + ' · Spend & ROI' : 'Spend & ROI'} back={back} right={shareBtn} />
      <div style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 22px 48px' }}>
        {clients == null || loading ? <div style={{ ...card, color: MUTED, fontSize: 13 }}>Loading…</div>
          : !c ? <div style={{ ...card, color: MUTED, fontSize: 13 }}>Client not found.</div>
          : !r ? (
            <div style={{ ...card, textAlign: 'center', padding: '48px 20px' }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: NAVY, marginBottom: 6 }}>No spend and ROI report for {c.name} yet</div>
              <div style={{ fontSize: 13, color: MUTED }}>Once their vendor reports and scorecard are compiled, the report will show here.</div>
            </div>
          ) : <Report r={r} />}
      </div>
    </div>
  )
}

// Totals and $ back per $1 for a report.
function totals(r) {
  const spend = r.months.reduce((t, m) => t + m.spend, 0)
  const revenue = r.months.reduce((t, m) => t + m.revenue, 0)
  return { spend, revenue, ret: spend ? revenue / spend : 0 }
}

const REV = '#257DE0'
const SPEND = '#F47230'
const RATING = [
  [5, 'Strong', '#DCFCE7', '#166534'],
  [2, 'Paying off', '#DBEAFE', '#1E40AF'],
  [0.0001, 'Below target', '#FEF3C7', '#92400E'],
  [-Infinity, 'No tracked patients yet', '#FEE2E2', '#991B1B'],
]
const rating = (x) => RATING.find(([min]) => x >= min)
const money = (v) => '$' + Math.round(v).toLocaleString('en-US')
const short = (v) => v >= 1e6 ? '$' + (v / 1e6).toFixed(2) + 'M' : '$' + Math.round(v / 1000) + 'k'
const Pill = ({ x, bold }) => { const [, l, bg, fg] = rating(x); return <span style={{ display: 'inline-block', padding: bold ? '3px 9px' : '2px 7px', borderRadius: 2, fontSize: bold ? 12 : 11, fontWeight: 600, letterSpacing: '0.02em', whiteSpace: 'nowrap', background: bg, color: fg }}>{l}</span> }

function Report({ r }) {
  const t = totals(r)
  const [hover, setHover] = useState(null)
  const [showMonths, setShowMonths] = useState(false)
  const max = Math.max(...r.months.map((m) => m.revenue))
  const hm = hover == null ? null : r.months[hover]
  return (
    <>
      <div style={{ background: NAVY, color: '#fff', borderRadius: 14, padding: '20px 22px', marginBottom: 18 }}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{r.title} — Marketing results</div>
        <div style={{ fontSize: 13, color: '#CBD5E0', marginTop: 4 }}>As of {fmtDate(r.asOf)}</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 600, color: NAVY }}>{r.period}</div>
        </div>
        <Pill x={t.ret} bold />
      </div>

      <div style={grid2}>
        <div style={card}>
          <div style={{ fontSize: 15, color: MUTED }}>Every $1 put into marketing brought back</div>
          <div style={{ fontSize: 52, fontWeight: 700, color: NAVY, lineHeight: 1.15 }}>${t.ret.toFixed(2)}</div>
          <div style={{ fontSize: 13, color: MUTED }}>in new patient treatment</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 10, margin: '18px 0 20px' }}>
            <Stat l="Invested" v={money(t.spend)} d="ads, TV, radio, SEO and fees" />
            <Stat l="Brought in" v={short(t.revenue)} d="accepted treatment" />
            <Stat l="New patients" v={r.newPatients} d={'from ' + r.inquiries.toLocaleString('en-US') + ' inquiries'} />
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: MUTED, marginBottom: 8 }}>
            <span><Sw c={REV} />Brought in</span><span><Sw c={SPEND} />Invested</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${r.months.length},minmax(0,1fr))`, gap: 6, alignItems: 'end', height: 150, borderBottom: '1px solid #E2E8F0' }} onMouseLeave={() => setHover(null)}>
            {r.months.map((m, i) => (
              <div key={m.label} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} style={{ display: 'flex', gap: 2, alignItems: 'flex-end', justifyContent: 'center', height: '100%', opacity: hover == null || hover === i ? 1 : 0.55 }}>
                <div style={{ width: '42%', maxWidth: 16, height: (m.revenue / max) * 100 + '%', background: REV, borderRadius: '4px 4px 0 0' }} />
                <div style={{ width: '42%', maxWidth: 16, height: (m.spend / max) * 100 + '%', background: SPEND, borderRadius: '4px 4px 0 0' }} />
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${r.months.length},minmax(0,1fr))`, gap: 6, fontSize: 11, color: MUTED, textAlign: 'center', marginTop: 4 }}>
            {r.months.map((m) => <div key={m.label}>{m.label}</div>)}
          </div>
          <div style={{ fontSize: 13, color: MUTED, marginTop: 10, minHeight: 20 }}>
            {hm ? <><strong style={{ color: TEXT }}>{hm.label}</strong> · invested {short(hm.spend)} · brought in {short(hm.revenue)} · ${(hm.revenue / hm.spend).toFixed(2)} back per $1</> : 'Hover or tap a month for details'}
          </div>
          <button onClick={() => setShowMonths((v) => !v)} aria-expanded={showMonths} style={{ marginTop: 14, width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 6, padding: '9px 12px', font: 'inherit', fontSize: 14, fontWeight: 600, color: NAVY, cursor: 'pointer' }}>
            <span>{showMonths ? 'Hide' : 'Show'} month by month</span>
            <span style={{ fontSize: 12, transform: showMonths ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}>▾</span>
          </button>
          {showMonths && (
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10, fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
              <thead>
                <tr>{['Month', 'Invested', 'Brought in', 'Per $1'].map((h, i) => <th key={h} style={{ ...mth, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {r.months.map((m) => {
                  const x = m.spend ? m.revenue / m.spend : 0
                  return (
                    <tr key={m.label}>
                      <td style={{ ...mtd, textAlign: 'left' }}>{FULL_MONTH[m.label] || m.label}</td>
                      <td style={mtd}>{money(m.spend)}</td>
                      <td style={mtd}>{money(m.revenue)}</td>
                      <td style={mtd}><strong style={{ color: NAVY }}>${x.toFixed(2)}</strong> <Pill x={x} /></td>
                    </tr>
                  )
                })}
                <tr style={{ fontWeight: 700 }}>
                  <td style={{ ...mtot, textAlign: 'left' }}>Total</td>
                  <td style={mtot}>{money(t.spend)}</td>
                  <td style={mtot}>{money(t.revenue)}</td>
                  <td style={mtot}>${t.ret.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        <div style={card}>
          <h3 style={h3}>How each channel is doing</h3>
          <p style={cap}>What every $1 spent on each channel brought back</p>
          {r.channels.map((c, i) => {
            const x = c.spend ? c.revenue / c.spend : 0
            return (
              <div key={c.name + c.vendor} style={{ padding: i ? '12px 0' : '4px 0 12px', borderTop: i ? '1px solid #E2E8F0' : 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: TEXT }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: MUTED }}>{c.vendor} · {short(c.spend)} in, {short(c.revenue)} back</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: TEXT }}>${x.toFixed(2)}</div>
                    <Pill x={x} />
                  </div>
                </div>
                <div style={{ height: 6, background: '#F1F5F9', borderRadius: 3, marginTop: 8 }}>
                  <div style={{ height: 6, width: Math.min(100, (x / 14) * 100) + '%', background: rating(x)[3], borderRadius: 3 }} />
                </div>
              </div>
            )
          })}
          <p style={{ fontSize: 12, color: MUTED, margin: '10px 0 0' }}>{r.channelsNote}</p>
        </div>
      </div>

      <p style={{ fontSize: 12, color: MUTED, marginTop: 24, lineHeight: 1.6 }}>How these numbers are counted: {r.method}</p>
    </>
  )
}

const Stat = ({ l, v, d }) => (
  <div style={{ background: '#F1F5F9', borderRadius: 8, padding: '10px 12px', minWidth: 0 }}>
    <div style={{ fontSize: 12, color: MUTED }}>{l}</div>
    <div style={{ fontSize: 20, fontWeight: 700, color: NAVY }}>{v}</div>
    <div style={{ fontSize: 11, color: MUTED }}>{d}</div>
  </div>
)
const Sw = ({ c }) => <i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: c, marginRight: 6, verticalAlign: -1 }} />

const FULL_MONTH = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' }
const mth = { fontSize: 12, fontWeight: 500, color: MUTED, padding: '6px 4px', borderBottom: '1px solid #E2E8F0' }
const mtd = { textAlign: 'right', padding: '8px 4px', borderBottom: '1px solid #E2E8F0', whiteSpace: 'nowrap' }
const mtot = { textAlign: 'right', padding: '8px 4px', borderTop: '2px solid #E2E8F0' }
const card = { background: '#fff', border: '1px solid #E2E8F0', borderRadius: 12, padding: 22, minWidth: 0 }
const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 20, alignItems: 'start' }
const h3 = { margin: 0, fontSize: 16, color: NAVY, fontWeight: 600 }
const cap = { margin: '2px 0 14px', fontSize: 13, color: '#4A5568' }
