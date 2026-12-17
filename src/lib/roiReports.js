// ─────────────────────────────────────────────────────────────────────
// Marketing Spend & ROI reports — one per client.
//
// The report DATA is not in the app code: each report is a JSON file in
// public/reports/<token>.json, where <token> is a long random string. That
// file is only fetched when someone opens the client's page or share link,
// so nobody can read a client's numbers out of the app's code, and nobody
// can reach another client's report by changing a number in a URL.
//
// Share link for a client: /reports/<token>.html — a standalone HTML page
// outside the app (no login, no app code). The app's own pages read the
// matching public/reports/<token>.json. Keep the two in step when updating.
// To add a client: save their report as public/reports/<new token>.json and
// .html
// (make a token with: python3 -c "import secrets;print(secrets.token_urlsafe(18))")
// and add an entry below. `match` = words that find the client by name.
//
// Stopgap until reports move into Supabase with per-client logins.
// ─────────────────────────────────────────────────────────────────────

export const ROI_REPORTS = [
  { match: ['burns', 'dream smile'], token: 'u9bRq2_OKz8uli9trpxnBon_' },
]

// The report entry ({ match, token }) for a client row, or null.
export const reportForClient = (client) => {
  const name = String(client?.name || '').toLowerCase()
  return ROI_REPORTS.find((r) => r.match.some((w) => name.includes(w))) || null
}

// Fetch a report's data by token. Returns null if the link is wrong.
// (A host serving the app for unknown paths returns HTML, not JSON — treat
// anything that isn't a report object as "not found".)
export async function loadReport(token) {
  if (!/^[A-Za-z0-9_-]{16,}$/.test(String(token || ''))) return null
  try {
    const res = await fetch(siteUrl('reports/' + token + '.json'), { cache: 'no-cache' })
    if (!res.ok) return null
    const data = await res.json()
    return data && Array.isArray(data.months) && Array.isArray(data.channels) ? data : null
  } catch { return null }
}

// The site lives on a subpath (GitHub Pages: /faa-app/) and routes with a
// hash (#/roi), so resolve report files against the page's folder, not '/'.
const siteUrl = (path) => new URL(path, window.location.origin + window.location.pathname).href
export const shareUrl = (token) => siteUrl('reports/' + token + '.html')
