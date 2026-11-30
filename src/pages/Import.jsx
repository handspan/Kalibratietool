import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { readSheet } from 'read-excel-file/browser'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { addMonths, CATEGORIES } from '../lib/status'
import Icon from '../components/Icon'

// Velden in de app, met woorden die vaak als kolomkop in Excel staan
const FIELDS = [
  { key: 'name', label: 'Naam', required: true, hints: ['naam', 'omschrijving', 'meetmiddel', 'instrument', 'description', 'name'] },
  { key: 'code', label: 'Eigen code (optioneel)', hints: ['code', 'id', 'nummer', 'nr', 'inventarisnummer'] },
  { key: 'serial_number', label: 'Serienummer', hints: ['serienummer', 'serie', 'serial', 'sn'] },
  { key: 'manufacturer', label: 'Fabrikant', hints: ['fabrikant', 'merk', 'manufacturer', 'brand'] },
  { key: 'model', label: 'Type', hints: ['type', 'model'] },
  { key: 'category', label: 'Categorie', hints: ['categorie', 'soort', 'category', 'groep'] },
  { key: 'measuring_range', label: 'Meetbereik', hints: ['meetbereik', 'bereik', 'range'] },
  { key: 'tolerance', label: 'Tolerantie', hints: ['tolerantie', 'nauwkeurigheid', 'tolerance'] },
  { key: 'location', label: 'Locatie', hints: ['locatie', 'afdeling', 'plaats', 'location', 'hal'] },
  { key: 'responsible', label: 'Verantwoordelijke', hints: ['verantwoordelijke', 'eigenaar', 'beheerder', 'owner'] },
  { key: 'last_calibration', label: 'Laatste kalibratie', hints: ['laatste kalibratie', 'kalibratiedatum', 'gekalibreerd', 'datum', 'last'] },
  { key: 'interval_months', label: 'Termijn (maanden)', hints: ['termijn', 'interval', 'frequentie', 'maanden'] },
  { key: 'warn_days', label: 'Waarschuwen (dagen vooraf)', hints: ['waarschuwen', 'waarschuwing', 'warn', 'dagen vooraf'] },
  { key: 'notes', label: 'Opmerkingen', hints: ['opmerkingen', 'opmerking', 'notities', 'notes', 'toelichting'] },
]

function norm(s) { return String(s ?? '').toLowerCase().trim() }

function guessMapping(headers) {
  const used = new Set()
  const map = {}
  for (const f of FIELDS) {
    const idx = headers.findIndex((h, i) => !used.has(i) && f.hints.some((w) => norm(h) === w))
      ?? -1
    const loose = idx >= 0 ? idx : headers.findIndex((h, i) => !used.has(i) && f.hints.some((w) => norm(h).includes(w)))
    if (loose >= 0) { map[f.key] = loose; used.add(loose) } else map[f.key] = -1
  }
  return map
}

function toDate(v) {
  if (!v) return null
  if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10)
  const s = String(v).trim()
  let m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  return null
}

function toCategory(v) {
  const s = norm(v)
  if (!s) return CATEGORIES[0]
  if (/(cmm|meetarm|scanner|tracker|3d)/.test(s)) return '3D-metrologie'
  if (/(koppel|moment)/.test(s)) return 'Koppel'
  if (/(sensor|acceleromet|druk|microfoon|microphone|hamer|hammer|kracht|trilling)/.test(s)) return 'Sensoren'
  if (/(eindmaat|kaliber|ring|draad)/.test(s)) return 'Vaste maatvoering'
  if (/(schuif|micro|meetklok|hoogte|voeler|hand)/.test(s)) return 'Handmeetmiddelen'
  return CATEGORIES.find((c) => norm(c) === s) ?? 'Overig'
}

export default function Import() {
  const navigate = useNavigate()
  const { company } = useAuth()
  const [rows, setRows] = useState(null)
  const [headers, setHeaders] = useState([])
  const [map, setMap] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null); setDone(null)
    try {
      const data = await readSheet(file)
      const headerRow = data.findIndex((r) => r.filter((c) => c !== null && c !== '').length >= 2)
      const hdr = data[headerRow].map((h) => String(h ?? ''))
      const body = data.slice(headerRow + 1).filter((r) => r.some((c) => c !== null && c !== ''))
      setHeaders(hdr); setRows(body); setMap(guessMapping(hdr))
    } catch {
      setError('Dit bestand kan niet worden gelezen. Gebruik een Excel-bestand (.xlsx).')
    }
  }

  function build(r) {
    const get = (k) => (map[k] >= 0 ? r[map[k]] : null)
    const last = toDate(get('last_calibration'))
    const interval = parseInt(get('interval_months'), 10) || 12
    return {
      company_id: company.id,
      name: String(get('name') ?? '').trim(),
      code: get('code') ? String(get('code')).trim() : null,
      serial_number: get('serial_number') ? String(get('serial_number')) : null,
      manufacturer: get('manufacturer') ? String(get('manufacturer')) : null,
      model: get('model') ? String(get('model')) : null,
      category: toCategory(get('category') ?? get('name')),
      measuring_range: get('measuring_range') ? String(get('measuring_range')) : null,
      tolerance: get('tolerance') ? String(get('tolerance')) : null,
      responsible: get('responsible') ? String(get('responsible')) : null,
      interval_months: interval,
      warn_days: parseInt(get('warn_days'), 10) || 30,
      notes: get('notes') ? String(get('notes')) : null,
      last_calibration: last,
      next_due: last ? addMonths(last, interval) : null,
      _location: get('location') ? String(get('location')).trim() : null,
    }
  }

  async function runImport() {
    setBusy(true); setError(null)
    const items = rows.map(build).filter((i) => i.name)
    // Ontbrekende locaties eerst aanmaken
    const { data: existing } = await supabase.from('locations').select('id, name')
    const locs = Object.fromEntries((existing ?? []).map((l) => [norm(l.name), l.id]))
    const missing = [...new Set(items.map((i) => i._location).filter((l) => l && !locs[norm(l)]))]
    if (missing.length) {
      const { data: created } = await supabase.from('locations')
        .insert(missing.map((name) => ({ name, company_id: company.id }))).select('id, name')
      ;(created ?? []).forEach((l) => { locs[norm(l.name)] = l.id })
    }
    const payload = items.map(({ _location, ...i }) => ({ ...i, location_id: _location ? locs[norm(_location)] : null }))
    // Per 200 rijen opslaan
    for (let n = 0; n < payload.length; n += 200) {
      const { error } = await supabase.from('instruments').insert(payload.slice(n, n + 200))
      if (error) {
        setError(error.code === '23505' ? 'Een van de codes in je bestand bestaat al. Laat de kolom Eigen code leeg om automatisch codes te laten toekennen.' : error.message)
        setBusy(false); return
      }
    }
    setBusy(false); setDone(payload.length)
  }

  const preview = rows ? rows.slice(0, 5).map(build) : []

  return (
    <div className="max-w-4xl space-y-5">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate hover:text-graphite">
        <Icon name="back" size={16} /> Terug
      </button>
      <h1 className="text-2xl font-bold md:text-3xl">Excel importeren</h1>
      <p className="max-w-prose text-slate">
        Kies je bestaande Excel-lijst. De bovenste rij moet de kolomnamen bevatten. We herkennen de kolommen zelf; controleer de koppeling en klik op importeren.
      </p>

      <label className="panel flex cursor-pointer items-center gap-3 border-dashed p-5 hover:border-machine">
        <Icon name="upload" />
        <span className="font-medium">Excel-bestand kiezen (.xlsx)</span>
        <input type="file" accept=".xlsx" className="sr-only" onChange={onFile} />
      </label>
      {error && <p className="rounded-md bg-bad/10 p-3 text-sm text-bad">{error}</p>}

      {done !== null ? (
        <div className="panel p-6">
          <h2 className="text-xl font-bold">{done} meetmiddelen geïmporteerd</h2>
          <p className="mt-1 text-slate">Elk meetmiddel heeft een code. Koppel nu eventueel foto's en certificaten, of print de labels.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => navigate('/meetmiddelen/bestanden')} className="btn-primary">Foto's en certificaten koppelen</button>
            <button onClick={() => navigate('/meetmiddelen')} className="btn-ghost">Naar meetmiddelen</button>
          </div>
        </div>
      ) : rows && (
        <>
          <section className="panel">
            <h2 className="border-b border-rule px-5 py-3 font-bold">Kolommen koppelen <span className="font-normal text-slate">({rows.length} rijen gevonden)</span></h2>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <div key={f.key} className="flex items-center gap-3">
                  <label className="w-40 shrink-0 text-sm font-medium" htmlFor={`map-${f.key}`}>{f.label}</label>
                  <select id={`map-${f.key}`} className="field py-1.5 text-sm" value={map[f.key]}
                    onChange={(e) => setMap({ ...map, [f.key]: Number(e.target.value) })}>
                    <option value={-1}>Niet importeren</option>
                    {headers.map((h, i) => <option key={i} value={i}>{h || `Kolom ${i + 1}`}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </section>

          <section className="panel overflow-x-auto">
            <h2 className="border-b border-rule px-5 py-3 font-bold">Voorbeeld van de eerste rijen</h2>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-slate">
                <tr className="border-b border-rule">
                  <th className="px-5 py-2 font-medium">Naam</th>
                  <th className="px-2 py-2 font-medium">Serienummer</th>
                  <th className="px-2 py-2 font-medium">Categorie</th>
                  <th className="px-2 py-2 font-medium">Laatste kalibratie</th>
                  <th className="px-2 py-2 font-medium">Volgende</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {preview.map((p, i) => (
                  <tr key={i}>
                    <td className="px-5 py-2">{p.name || <span className="text-bad">geen naam, wordt overgeslagen</span>}</td>
                    <td className="px-2 py-2">{p.serial_number || '—'}</td>
                    <td className="px-2 py-2">{p.category}</td>
                    <td className="px-2 py-2">{p.last_calibration || '—'}</td>
                    <td className="px-2 py-2">{p.next_due || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <button onClick={runImport} disabled={busy || map.name < 0} className="btn-primary">
            {busy ? 'Bezig met importeren…' : `${rows.length} meetmiddelen importeren`}
          </button>
        </>
      )}
    </div>
  )
}
