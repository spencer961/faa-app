import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Today from './routes/Today.jsx'
import Onboarding from './routes/Onboarding.jsx'
import Dashboard from './routes/Dashboard.jsx'
import SuccessMap from './routes/SuccessMap.jsx'
import Metrics from './routes/Metrics.jsx'
import Tasks from './routes/Tasks.jsx'
import ClientPortal from './routes/ClientPortal.jsx'
import SuperAdmin from './routes/SuperAdmin.jsx'
import ContentLibrary from './routes/ContentLibrary.jsx'
import VendorHub from './routes/VendorHub.jsx'
import SpendRoi from './routes/SpendRoi.jsx'
import Login, { Splash } from './routes/Login.jsx'
import { useAuth } from './lib/AuthContext.jsx'
import AppShell from './components/AppShell.jsx'

// Every "page" is now a route in one app. Each still lives in its own
// file — editing one doesn't touch the others.
export default function App() {
  // Gate the app behind a login — except the public prospect intake form,
  // which anyone can reach. While the session is being restored we show a
  // splash so the app never flashes.
  const { loading, user } = useAuth()
  const { pathname } = useLocation()
  const isPublic = pathname === '/onboarding'
  const routes = (
    <Routes>
      <Route path="/" element={<Today />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/success-map" element={<SuccessMap />} />
      <Route path="/metrics" element={<Metrics />} />
      <Route path="/tasks" element={<Tasks />} />
      <Route path="/portal" element={<ClientPortal />} />
      {/* Client Pulse merged into Client Updates — keep old links working. */}
      <Route path="/pulse" element={<Navigate to="/vendor-hub" replace />} />
      <Route path="/content" element={<ContentLibrary />} />
      <Route path="/vendor-hub" element={<VendorHub />} />
      <Route path="/roi" element={<SpendRoi />} />
      <Route path="/roi/:clientId" element={<SpendRoi />} />
      <Route path="/admin" element={<SuperAdmin />} />
    </Routes>
  )

  if (loading) return <Splash />
  if (!user && !isPublic) return <Login />
  // Logged-in staff always get the app shell (sidebar). A logged-out prospect
  // on the public intake form gets it bare — no sidebar.
  return user ? <AppShell>{routes}</AppShell> : routes
}
