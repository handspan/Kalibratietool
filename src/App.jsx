import { lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import InstrumentDetail from './pages/InstrumentDetail'
import Instruments from './pages/Instruments'
import InstrumentForm from './pages/InstrumentForm'
import Calibrations from './pages/Calibrations'
import CalibrationForm from './pages/CalibrationForm'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

const Scan = lazy(() => import('./pages/Scan'))
const Labels = lazy(() => import('./pages/Labels'))
const Import = lazy(() => import('./pages/Import'))
const BulkFiles = lazy(() => import('./pages/BulkFiles'))

function Gate() {
  const { session, profile, loading } = useAuth()
  if (loading) return <div className="p-10 text-slate">Laden…</div>
  if (!session) return <Login />
  if (!profile) return <Onboarding />
  return <Layout />
}

function AdminOnly({ children }) {
  const { isAdmin } = useAuth()
  return isAdmin ? children : <Navigate to="/" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Gate />}>
            <Route index element={<Dashboard />} />
            <Route path="scannen" element={<Scan />} />
            <Route path="m/:code" element={<InstrumentDetail />} />
            <Route path="meetmiddelen" element={<AdminOnly><Instruments /></AdminOnly>} />
            <Route path="meetmiddelen/nieuw" element={<AdminOnly><InstrumentForm /></AdminOnly>} />
            <Route path="meetmiddelen/importeren" element={<AdminOnly><Import /></AdminOnly>} />
            <Route path="meetmiddelen/bestanden" element={<AdminOnly><BulkFiles /></AdminOnly>} />
            <Route path="meetmiddelen/:id/bewerken" element={<AdminOnly><InstrumentForm /></AdminOnly>} />
            <Route path="labels" element={<AdminOnly><Labels /></AdminOnly>} />
            <Route path="kalibraties" element={<AdminOnly><Calibrations /></AdminOnly>} />
            <Route path="kalibraties/nieuw" element={<AdminOnly><CalibrationForm /></AdminOnly>} />
            <Route path="rapporten" element={<AdminOnly><Reports /></AdminOnly>} />
            <Route path="instellingen" element={<AdminOnly><Settings /></AdminOnly>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
