import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchInstruments } from '../lib/data'
import { statusOf, STATUS, daysUntil, formatDate } from '../lib/status'
import { useAuth } from '../lib/auth'
import StatusBadge from '../components/StatusBadge'
import Icon from '../components/Icon'

export default function Dashboard() {
  const { isAdmin, profile } = useAuth()
  const [items, setItems] = useState(null)

  useEffect(() => { fetchInstruments().then(setItems).catch(() => setItems([])) }, [])

  if (!items) return <p className="text-slate">Laden…</p>

  const counts = { ok: 0, warn: 0, bad: 0, away: 0 }
  items.forEach((i) => { const s = statusOf(i); if (s in counts) counts[s]++ })
  const active = items.filter((i) => i.status !== 'retired')
  const overdue = active.filter((i) => statusOf(i) === 'bad')
  const soon = active
    .filter((i) => statusOf(i) === 'warn')
    .sort((a, b) => (a.next_due ?? '').localeCompare(b.next_due ?? ''))

  const firstName = profile?.full_name?.split(' ')[0]
  const h = new Date().getHours()
  const greeting = h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">{firstName ? `${greeting}, ${firstName}` : 'Overzicht'}</h1>
          <p className="text-slate">{active.length} meetmiddelen in gebruik</p>
        </div>
        <Link to="/scannen" className="btn-primary hidden md:inline-flex"><Icon name="scan" /> Scannen</Link>
      </div>

      {/* Tellers */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {['ok', 'warn', 'bad', 'away'].map((k) => (
          <div key={k} className="panel overflow-hidden">
            <div className="h-1.5" style={{ background: STATUS[k].color }} />
            <div className="p-4">
              <div className="condensed tabular text-5xl font-extrabold leading-none" style={{ color: STATUS[k].color }}>
                {counts[k]}
              </div>
              <div className="mt-2 text-sm font-medium text-slate">{STATUS[k].label}</div>
            </div>
          </div>
        ))}
      </div>

      {items.length === 0 && isAdmin && (
        <div className="panel p-6 md:p-8">
          <h2 className="text-xl font-bold">Begin met je meetmiddelen</h2>
          <p className="mt-1 max-w-prose text-slate">
            Heb je al een lijst in Excel? Importeer die in één keer. Of voeg je eerste meetmiddel met de hand toe.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/meetmiddelen/importeren" className="btn-primary"><Icon name="upload" /> Excel importeren</Link>
            <Link to="/meetmiddelen/nieuw" className="btn-ghost"><Icon name="plus" /> Meetmiddel toevoegen</Link>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <DueList title="Niet gebruiken" empty="Geen afgekeurde of verlopen meetmiddelen." items={overdue} />
        <DueList title="Verloopt binnenkort" empty="Niets verloopt binnenkort." items={soon} />
      </div>
    </div>
  )
}

function DueList({ title, empty, items }) {
  return (
    <section className="panel">
      <h2 className="border-b border-rule px-4 py-3 font-bold">{title} <span className="text-slate">({items.length})</span></h2>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-slate">{empty}</p>
      ) : (
        <ul className="divide-y divide-rule">
          {items.slice(0, 8).map((i) => {
            const d = daysUntil(i.next_due)
            return (
              <li key={i.id}>
                <Link to={`/m/${i.code}`} className="flex items-center gap-3 px-4 py-3 hover:bg-steel/60">
                  <span className="condensed w-14 shrink-0 font-bold text-slate">{i.code}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{i.name}</span>
                    <span className="block text-sm text-slate">
                      {i.next_due ? `${formatDate(i.next_due)}${d < 0 ? ` · ${-d} dagen te laat` : ''}` : 'Geen kalibratiedatum'}
                    </span>
                  </span>
                  <StatusBadge instrument={i} />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
