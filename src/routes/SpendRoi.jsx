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
// and ROI report (vendor-reported vs. practice-tracked). Reports come from
// lib/roiReports.js (point-in-time snapshots), matched to clients by name;
// clients without one show an empty state for now. Respects Client Mode:
// when the app is locked to one client, /roi goes straight to that client
// and other clients' pages are blocked.
// ─────────────────────────────────────────────────────────────────────

const BLUE = '#2B6CB0'
const GREEN = '#38A169'
const TAG = {
  tie: { label: 'Vendor-reported', bg: '#BEE3F8', fg: '#2A4365' },
  pt: { label: 'Practice-tracked', bg: '#C6F6D5', fg: '#22543D' },
  ch: { label: 'Channel ROI', bg: '#E9D8FD', fg: '#44337A' },
}
const fmtDate = (d) => { try { return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) } catch { return d } }
const fmtK = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 'K'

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
  const k = r?.kpis?.find((x) => x.good) || r?.kpis?.[0]
  return (
    <Link to={'/roi/' + c.id} style={{ ...card, padding: '16px 18px', textDecoration: 'none', display: 'block', borderTop: '3px solid ' + clientColor(c) }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: NAVY, marginBottom: 2 }}>{c.name}</div>
      <div style={{ fontSize: 12, color: MUTED, minHeight: 16 }}>{c.doctor || ''}</div>
      {r ? (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: k?.good ? '#22543D' : NAVY, lineHeight: 1.2 }}>{k?.value}</div>
          <div style={{ fontSize: 12, color: TEXT }}>{k?.label}</div>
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
  const [filter, setFilter] = useState('all')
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
          ) : <Report r={r} filter={filter} setFilter={setFilter} />}
      </div>
    </div>
  )
}

function Report({ r, filter, setFilter }) {
  const maxRoi = Math.max(...r.roiByPeriod.map((d) => d.value))
  const maxRev = Math.max(...r.revenueCompare.map((d) => Math.max(d.vendor, d.practice)))
  const maxSpend = Math.max(...r.spend.map((b) => b.value))
  const rows = r.ledger.filter((x) => filter === 'all' || (filter === 'tie' ? x.src === 'tie' : x.src !== 'tie'))
  const nTie = r.ledger.filter((x) => x.src === 'tie').length

  return (
    <>
      <div style={{ background: NAVY, color: '#fff', borderRadius: 14, padding: '20px 22px', marginBottom: 18 }}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{r.title} — Marketing spend and ROI</div>
        <div style={{ fontSize: 13, color: '#CBD5E0', marginTop: 4 }}>{r.practice} · {r.location} · As of {fmtDate(r.asOf)}</div>
      </div>

      <p style={{ fontSize: 13.5, color: '#4A5568', margin: '0 0 14px' }}>
        <Tag t="tie" /> figures come from {r.vendorName}’s email reports and recaps. <Tag t="pt" /> figures come from the practice’s own Metrics Scorecard and ROI by Source sheet. {r.summary}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14, marginBottom: 22 }}>
        {r.kpis.map((k) => (
          <div key={k.label} style={{ ...card, borderLeft: '4px solid ' + (k.src === 'pt' ? '#2F855A' : BLUE), borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: k.good ? '#22543D' : NAVY, lineHeight: 1.2 }}>{k.value}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: TEXT, marginTop: 4 }}>{k.label}</div>
            <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{k.detail}</div>
          </div>
        ))}
      </div>

      <div style={grid2}>
        <div style={card}>
          <h3 style={h3}>Reported {r.vendorName} ROI by period</h3>
          <p style={cap}><Tag t="tie" /> return on ad spend for every period reported by email.</p>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', gap: 12, height: 220, padding: '24px 8px 8px', borderBottom: '1px solid #E2E8F0' }}>
            {r.roiByPeriod.map((d) => (
              <div key={d.label} style={colItem}>
                <div style={colVal}>{d.value.toFixed(d.value % 1 ? 2 : 1)}x</div>
                <div style={{ width: '100%', maxWidth: 56, height: Math.round((d.value / maxRoi) * 140), background: d.highlight ? BLUE : '#CBD5E0', borderRadius: '6px 6px 0 0' }} />
                <div style={colLbl}>{d.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={card}>
          <h3 style={h3}>Vendor-reported vs. practice-tracked revenue</h3>
          <p style={cap}>Same periods, measured two ways: {r.vendorName}’s reports vs. the practice’s Metrics Scorecard.</p>
          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: MUTED, marginBottom: 10 }}>
            <span><Sw c={BLUE} />Vendor-reported</span><span><Sw c={GREEN} />Practice-tracked</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', gap: 24, height: 200, padding: '24px 12px 8px', borderBottom: '1px solid #E2E8F0' }}>
            {r.revenueCompare.map((d) => (
              <div key={d.label} style={colItem}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: '100%' }}>
                  {[[d.vendor, BLUE], [d.practice, GREEN]].map(([v, c], i) => (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                      <div style={colVal}>{fmtK(v)}</div>
                      <div style={{ width: 40, height: Math.max(8, Math.round((v / maxRev) * 130)), background: c, borderRadius: '6px 6px 0 0' }} />
                    </div>
                  ))}
                </div>
                <div style={colLbl}>{d.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ ...grid2, marginTop: 20 }}>
        <div style={card}>
          <h3 style={h3}>Channel ROI by source</h3>
          <p style={cap}><Tag t="pt" /> · {r.channelsCaption}</p>
          <div style={tableWrap}>
            <table style={table}>
              <thead><tr><th style={th}>Channel</th><th style={thNum}>Spend</th><th style={thNum}>Tracked rev.</th><th style={thNum}>ROI</th></tr></thead>
              <tbody>{r.channels.map((c) => (
                <tr key={c.name}><td style={{ ...td, fontWeight: 600 }}>{c.name}</td><td style={tdNum}>{c.spend}</td><td style={tdNum}>{c.rev}</td><td style={tdNum}><Roi v={c.roi} /></td></tr>
              ))}</tbody>
            </table>
          </div>
          <p style={{ fontSize: 12, color: MUTED, marginTop: 10 }}>{r.channelsNote}</p>
        </div>

        <div style={card}>
          <h3 style={h3}>Documented spend</h3>
          <p style={cap}>Dollar figures documented in vendor reports and the ROI by Source sheet. Monthly rates are marked /mo; other entries are period totals.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {r.spend.map((b) => (
              <div key={b.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13.5, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600, color: TEXT }}>{b.label}</span><span style={{ fontWeight: 700, color: NAVY, whiteSpace: 'nowrap' }}>{b.display}</span>
                </div>
                <div style={{ height: 12, background: '#EDF2F7', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: Math.max(3, Math.round((b.value / maxSpend) * 100)) + '%', background: b.highlight ? BLUE : '#718096', borderRadius: 999 }} />
                </div>
                <div style={{ fontSize: 12, color: MUTED, marginTop: 3 }}>{b.meta}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, margin: '28px 0 14px' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 600, color: NAVY }}>Complete spend and ROI ledger</div>
          <div style={{ fontSize: 13.5, color: '#4A5568' }}>Filter by source: the vendor’s reports, or the practice’s own tracking and channel ROI.</div>
        </div>
        <div style={{ display: 'inline-flex', background: '#EDF2F7', padding: 4, borderRadius: 8, gap: 4 }}>
          {[['all', 'All (' + r.ledger.length + ')'], ['tie', 'Vendor-reported (' + nTie + ')'], ['pt', 'Practice-tracked and channels (' + (r.ledger.length - nTie) + ')']].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} style={{ border: 'none', background: filter === k ? '#fff' : 'transparent', padding: '6px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, color: filter === k ? NAVY : '#4A5568', cursor: 'pointer' }}>{l}</button>
          ))}
        </div>
      </div>
      <div style={tableWrap}>
        <table style={table}>
          <thead><tr><th style={th}>Period</th><th style={th}>Source</th><th style={th}>Channel</th><th style={thNum}>Spend</th><th style={thNum}>Revenue</th><th style={thNum}>ROI</th><th style={th}>Notes</th></tr></thead>
          <tbody>{rows.map((x, i) => (
            <tr key={i} style={{ background: i % 2 ? '#F8FAFC' : '#fff' }}>
              <td style={{ ...td, fontWeight: 600 }}>{x.period}</td><td style={td}><Tag t={x.src} /></td><td style={td}>{x.channel}</td>
              <td style={tdNum}>{x.spend}</td><td style={tdNum}>{x.revenue}</td><td style={tdNum}><Roi v={x.roi} /></td><td style={td}>{x.notes}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div style={{ marginTop: 16, background: '#EBF4FF', borderLeft: '4px solid ' + BLUE, padding: '14px 16px', fontSize: 13, color: TEXT }}>
        <strong style={{ color: NAVY }}>Methodology: </strong>{r.methodology}
      </div>
    </>
  )
}

const Tag = ({ t }) => <span style={{ display: 'inline-block', padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', background: TAG[t].bg, color: TAG[t].fg }}>{TAG[t].label}</span>
const Sw = ({ c }) => <i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: c, marginRight: 6, verticalAlign: -1 }} />
function Roi({ v }) {
  if (!v || v === '—') return '—'
  const n = parseFloat(v.replace(/[^0-9.]/g, ''))
  const [bg, fg] = v.trim().startsWith('-') ? ['#FED7D7', '#822727'] : n < 2 ? ['#FEFCBF', '#744210'] : ['#C6F6D5', '#22543D']
  return <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: bg, color: fg }}>{v}</span>
}

const card = { background: '#fff', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20, minWidth: 0 }
const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 20 }
const h3 = { margin: '0 0 4px', fontSize: 15, color: NAVY, fontWeight: 600 }
const cap = { margin: '0 0 18px', fontSize: 12.5, color: '#4A5568' }
const colItem = { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }
const colVal = { fontSize: 12, fontWeight: 700, color: NAVY, marginBottom: 6 }
const colLbl = { fontSize: 11.5, color: '#4A5568', textAlign: 'center', marginTop: 8, lineHeight: 1.25 }
const tableWrap = { overflowX: 'auto', background: '#fff', border: '1px solid #E2E8F0', borderRadius: 10 }
const table = { width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }
const th = { background: NAVY, color: '#fff', textAlign: 'left', padding: '10px 12px', fontWeight: 600, whiteSpace: 'nowrap' }
const thNum = { ...th, textAlign: 'right' }
const td = { padding: '10px 12px', borderTop: '1px solid #E2E8F0', verticalAlign: 'top', color: TEXT }
const tdNum = { ...td, textAlign: 'right', whiteSpace: 'nowrap' }
