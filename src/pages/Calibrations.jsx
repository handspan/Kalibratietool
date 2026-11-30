import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { fetchInstruments } from '../lib/data'
import { daysUntil, formatDate } from '../lib/status'
import StatusBadge from '../components/StatusBadge'
import Icon from '../components/Icon'

export default function Calibrations() {
  const [items, setItems] = useState(null)
  const [recent, setRecent] = useState([])

  useEffect(() => {
    fetchInstruments().then(setItems)
    supabase.from('calibrations').select('*, instruments(code, name), labs(name)')
      .order('performed_on', { ascending: false }).limit(10)
      .then(({ data }) => setRecent(data ?? []))
  }, [])

  if (!items) return <p className="text-slate">Laden…</p>

  const active = items.filter((i) => i.status === 'active')
  const byDays = (min, max) => active
    .filter((i) => { const d = daysUntil(i.next_due); return d !== null && d >= min && d <= max })
    .sort((a, b) => a.next_due.localeCompare(b.next_due))
  const overdue = active.filter((i) => i.next_due === null || daysUntil(i.next_due) < 0)
  const atLab = items.filter((i) => i.status === 'in_calibration')
  const labGroups = atLab.reduce((acc, i) => {
    const k = i.labs?.name || 'Onbekend lab'
    ;(acc[k] ||= []).push(i)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Kalibraties</h1>
          <p className="text-slate">Wat moet er weg, wat is er weg, en wat is er terug.</p>
        </div>
        <Link to="/kalibraties/nieuw" className="btn-primary"><Icon name="plus" size={18} /> Kalibratie registreren</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Group title="Te laat of nooit gekalibreerd" items={overdue} empty="Niets te laat." />
        <Group title="Binnen 30 dagen" items={byDays(0, 30)} empty="Niets in de komende 30 dagen." />
        <Group title="Over 31 tot 90 dagen" items={byDays(31, 90)} empty="Niets in deze periode." />

        <section className="panel">
          <h2 className="border-b border-rule px-4 py-3 font-bold">Bij het lab <span className="text-slate">({atLab.length})</span></h2>
          {atLab.length === 0 ? <p className="px-4 py-5 text-slate">Er is nu niets weg voor kalibratie.</p> : (
            Object.entries(labGroups).map(([lab, list]) => (
              <div key={lab} className="border-b border-rule last:border-0">
                <div className="flex items-center gap-2 bg-steel/50 px-4 py-2 text-sm font-semibold"><Icon name="truck" size={16} /> {lab} · {list.length}</div>
                <ul className="divide-y divide-rule">
                  {list.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-4 py-2.5">
                      <Link to={`/m/${i.code}`} className="min-w-0 flex-1 hover:underline">
                        <span className="condensed mr-2 font-bold">{i.code}</span>{i.name}
                      </Link>
                      <Link to={`/kalibraties/nieuw?m=${i.id}`} className="text-sm font-semibold text-machine hover:underline">Terug, registreren</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="panel">
        <h2 className="border-b border-rule px-4 py-3 font-bold">Laatst geregistreerd</h2>
        {recent.length === 0 ? <p className="px-4 py-5 text-slate">Nog geen kalibraties geregistreerd.</p> : (
          <ul className="divide-y divide-rule">
            {recent.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-[15px]">
                <span className="tabular w-28">{formatDate(c.performed_on)}</span>
                <Link to={`/m/${c.instruments?.code}`} className="min-w-0 flex-1 hover:underline">
                  <span className="condensed mr-2 font-bold">{c.instruments?.code}</span>{c.instruments?.name}
                </Link>
                <span className="text-sm text-slate">{c.kind === 'internal' ? 'Interne controle' : c.labs?.name}</span>
                <span className={`text-sm font-semibold ${c.result === 'pass' ? 'text-ok' : 'text-bad'}`}>{c.result === 'pass' ? 'Goedgekeurd' : 'Buiten tolerantie'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Group({ title, items, empty }) {
  return (
    <section className="panel">
      <h2 className="border-b border-rule px-4 py-3 font-bold">{title} <span className="text-slate">({items.length})</span></h2>
      {items.length === 0 ? <p className="px-4 py-5 text-slate">{empty}</p> : (
        <ul className="divide-y divide-rule">
          {items.map((i) => (
            <li key={i.id}>
              <Link to={`/m/${i.code}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-steel/50">
                <span className="condensed w-14 shrink-0 font-bold">{i.code}</span>
                <span className="min-w-0 flex-1 truncate">{i.name}</span>
                <span className="tabular text-sm text-slate">{formatDate(i.next_due)}</span>
                <StatusBadge instrument={i} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
