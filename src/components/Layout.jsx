import { Suspense } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import Icon from './Icon'

const ADMIN_NAV = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/scannen', label: 'Scannen', icon: 'scan' },
  { to: '/meetmiddelen', label: 'Meetmiddelen', icon: 'list' },
  { to: '/kalibraties', label: 'Kalibraties', icon: 'calendar' },
  { to: '/rapporten', label: 'Rapporten', icon: 'report' },
  { to: '/instellingen', label: 'Instellingen', icon: 'settings' },
]
const MEMBER_NAV = ADMIN_NAV.slice(0, 2)
// Op mobiel: scanknop in het midden, rapporten via de desktop
const MOBILE_ORDER = ['/', '/meetmiddelen', '/scannen', '/kalibraties', '/instellingen']

export default function Layout() {
  const { isAdmin, company, profile, signOut } = useAuth()
  const nav = isAdmin ? ADMIN_NAV : MEMBER_NAV
  const mobileNav = MOBILE_ORDER.map((to) => nav.find((n) => n.to === to)).filter(Boolean)

  return (
    <div className="min-h-screen md:flex">
      {/* Zijbalk op desktop */}
      <aside className="no-print hidden w-60 shrink-0 flex-col bg-graphite text-white md:flex">
        <Link to="/" className="flex items-center gap-3 px-5 py-5">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <div className="leading-tight">
            <div className="font-bold">Kalibratietool</div>
            <div className="truncate text-xs text-white/60">{company?.name}</div>
          </div>
        </Link>
        <nav className="flex flex-1 flex-col gap-0.5 px-3">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md border-l-[3px] px-3 py-2.5 text-[15px] ${isActive ? 'border-signal bg-white/10 font-semibold text-white' : 'border-transparent text-white/70 hover:bg-white/6 hover:text-white'}`}>
              <Icon name={n.icon} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 px-5 py-4 text-sm">
          <div className="truncate text-white/80">{profile?.full_name || profile?.email}</div>
          <button onClick={signOut} className="mt-1 flex items-center gap-2 text-white/60 hover:text-white">
            <Icon name="logout" size={16} /> Uitloggen
          </button>
        </div>
      </aside>

      {/* Kopbalk op mobiel */}
      <header className="no-print flex items-center justify-between border-b-[3px] border-signal bg-graphite px-4 py-3 text-white md:hidden">
        <Link to="/" className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          <span className="font-bold">{company?.name || 'Kalibratietool'}</span>
        </Link>
        <button onClick={signOut} aria-label="Uitloggen" className="p-1 text-white/70"><Icon name="logout" /></button>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
        <Suspense fallback={<p className="text-slate">Laden…</p>}>
          <Outlet />
        </Suspense>
      </main>

      {/* Onderbalk op mobiel, met scanknop in het midden */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-plate pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="flex items-end justify-around px-2">
          {mobileNav.map((n) =>
            n.to === '/scannen' ? (
              <NavLink key={n.to} to={n.to}
                className="-mt-6 flex flex-col items-center gap-1 pb-2 text-xs font-semibold text-graphite">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-steel bg-machine text-white shadow-md">
                  <Icon name="scan" size={28} />
                </span>
                Scannen
              </NavLink>
            ) : (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 border-t-[3px] px-2 pb-2.5 pt-2 text-[11px] ${isActive ? 'border-signal font-semibold text-graphite' : 'border-transparent text-slate'}`}>
                <Icon name={n.icon} size={22} />
                {n.label}
              </NavLink>
            ),
          )}
        </div>
      </nav>
    </div>
  )
}
