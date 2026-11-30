import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { fetchInstruments } from '../lib/data'
import { statusOf, STATUS, formatDate } from '../lib/status'
import Icon from '../components/Icon'

export default function Reports() {
  const { company } = useAuth()
  const [rows, setRows] = useState(null)
  const [view, setView] = useState('audit')
  const [deviations, setDeviations] = useState([])

  useEffect(() => {
    Promise.all([
      fetchInstruments(),
      supabase.from('calibrations').select('instrument_id, performed_on, certificate_number, result, kind, labs(name)').order('performed_on', { ascending: false }),
    ]).then(([inst, { data: cals }]) => {
      const last = {}
      ;(cals ?? []).forEach((c) => { if (!last[c.instrument_id]) last[c.instrument_id] = c })
      setRows(inst.filter((i) => i.status !== 'retired').map((i) => ({ ...i, lastCal: last[i.id] })))
      setDeviations((cals ?? []).filter((c) => c.result === 'fail').map((c) => ({ ...c, inst: inst.find((i) => i.id === c.instrument_id) })))
    })
  }, [])

  function exportCsv() {
    const header = ['Code', 'Naam', 'Categorie', 'Serienummer', 'Locatie', 'Status', 'Laatste kalibratie', 'Volgende kalibratie', 'Lab', 'Certificaat']
    const lines = rows.map((r) => [
      r.code, r.name, r.category, r.serial_number, r.locations?.name, STATUS[statusOf(r)].label,
      r.last_calibration, r.next_due, r.lastCal?.kind === 'internal' ? 'Intern' : r.lastCal?.labs?.name, r.lastCal?.certificate_number,
    ].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'))
    const blob = new Blob(['﻿' + [header.join(';'), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `auditoverzicht-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  if (!rows) return <p className="text-slate">Laden…</p>
  const counts = rows.reduce((acc, r) => { const s = statusOf(r); acc[s] = (acc[s] || 0) + 1; return acc }, {})

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Rapporten</h1>
          <div className="mt-2 flex gap-1 rounded-md bg-plate p-1 text-sm">
            {[['audit', 'Auditoverzicht'], ['dev', 'Afwijkingen']].map(([k, l]) => (
              <button key={k} onClick={() => setView(k)} className={`rounded px-3 py-1.5 ${view === k ? 'bg-graphite font-semibold text-white' : 'text-slate'}`}>{l}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="btn-ghost"><Icon name="print" size={18} /> Afdrukken of PDF</button>
          {view === 'audit' && <button onClick={exportCsv} className="btn-primary">Exporteren naar Excel</button>}
        </div>
      </div>

      <div className="panel p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-4">
          <div>
            <h2 className="text-xl font-bold">{view === 'audit' ? 'Overzicht meetmiddelen en kalibratiestatus' : 'Afwijkingenrapport'}</h2>
            <p className="text-slate">{company?.name} · opgemaakt op {formatDate(new Date().toISOString().slice(0, 10))}</p>
          </div>
          {view === 'audit' && (
            <p className="text-sm text-slate">
              {rows.length} meetmiddelen: {Object.entries(counts).map(([k, n]) => `${n} ${STATUS[k].label.toLowerCase()}`).join(', ')}
            </p>
          )}
        </div>

        {view === 'audit' ? (
          <div className="overflow-x-auto">
            <table className="mt-3 w-full min-w-[720px] text-left text-sm">
              <thead className="text-slate">
                <tr className="border-b border-rule">
                  <th className="py-2 pr-3 font-medium">Code</th>
                  <th className="py-2 pr-3 font-medium">Meetmiddel</th>
                  <th className="py-2 pr-3 font-medium">Serienummer</th>
                  <th className="py-2 pr-3 font-medium">Laatste</th>
                  <th className="py-2 pr-3 font-medium">Volgende</th>
                  <th className="py-2 pr-3 font-medium">Lab en certificaat</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {rows.map((r) => {
                  const st = STATUS[statusOf(r)]
                  return (
                    <tr key={r.id} className="break-inside-avoid">
                      <td className="condensed py-2 pr-3 font-bold">{r.code}</td>
                      <td className="py-2 pr-3">{r.name}</td>
                      <td className="py-2 pr-3">{r.serial_number || '—'}</td>
                      <td className="tabular py-2 pr-3">{formatDate(r.last_calibration)}</td>
                      <td className="tabular py-2 pr-3">{formatDate(r.next_due)}</td>
                      <td className="py-2 pr-3">
                        {r.lastCal ? `${r.lastCal.kind === 'internal' ? 'Intern' : r.lastCal.labs?.name ?? ''}${r.lastCal.certificate_number ? `, ${r.lastCal.certificate_number}` : ''}` : '—'}
                      </td>
                      <td className="py-2 font-semibold" style={{ color: st.color }}>{st.label}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : deviations.length === 0 ? (
          <p className="mt-4 text-slate">Er zijn geen kalibraties buiten tolerantie geregistreerd.</p>
        ) : (
          <table className="mt-3 w-full text-left text-sm">
            <thead className="text-slate">
              <tr className="border-b border-rule">
                <th className="py-2 pr-3 font-medium">Datum</th>
                <th className="py-2 pr-3 font-medium">Meetmiddel</th>
                <th className="py-2 pr-3 font-medium">Lab</th>
                <th className="py-2 font-medium">Certificaat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {deviations.map((d, n) => (
                <tr key={n}>
                  <td className="tabular py-2 pr-3">{formatDate(d.performed_on)}</td>
                  <td className="py-2 pr-3"><span className="condensed mr-2 font-bold">{d.inst?.code}</span>{d.inst?.name}</td>
                  <td className="py-2 pr-3">{d.kind === 'internal' ? 'Intern' : d.labs?.name || '—'}</td>
                  <td className="py-2">{d.certificate_number || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
