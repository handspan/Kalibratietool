import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { fetchInstruments, fetchLabs, safeFileName } from '../lib/data'
import Icon from '../components/Icon'

// Haalt de code van het meetmiddel uit het begin van de bestandsnaam, bijv. "D01_schuifmaat.jpg" -> "D01"
function matchInstrument(fileName, instruments) {
  const stem = fileName.replace(/\.[^.]+$/, '').toUpperCase()
  const first = stem.split(/[_\s.]+/)[0]
  return instruments.find((i) => i.code.toUpperCase() === first)
    ?? instruments.find((i) => stem.startsWith(i.code.toUpperCase() + '-'))
}

// Certificaat: "D01_2026-03-12_CERT-123.pdf". Datum en nummer zijn optioneel; "AFGEKEURD" in de naam = buiten tolerantie.
function parseCertificate(fileName, inst) {
  const stem = fileName.replace(/\.[^.]+$/, '')
  const date = stem.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? inst?.last_calibration ?? ''
  const parts = stem.split('_').filter((p) => p && p.toUpperCase() !== inst?.code.toUpperCase() && p !== date && !/afgekeurd/i.test(p))
  return {
    performed_on: date,
    certificate_number: parts[0] ?? '',
    result: /afgekeurd|buiten.?tolerantie|fail/i.test(stem) ? 'fail' : 'pass',
  }
}

export default function BulkFiles() {
  const navigate = useNavigate()
  const { company, user } = useAuth()
  const [instruments, setInstruments] = useState([])
  const [labs, setLabs] = useState([])
  const [photos, setPhotos] = useState([])
  const [certs, setCerts] = useState([])
  const [defaultLab, setDefaultLab] = useState('')
  const [newLab, setNewLab] = useState('')
  const [lock, setLock] = useState(true)
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState(null)

  useEffect(() => {
    fetchInstruments().then(setInstruments)
    fetchLabs().then((l) => { setLabs(l); if (l[0]) setDefaultLab(l[0].id) })
  }, [])

  function pickPhotos(e) {
    const files = [...(e.target.files ?? [])]
    setPhotos(files.map((file) => ({ file, instrument_id: matchInstrument(file.name, instruments)?.id ?? '' })))
    setReport(null)
  }
  function pickCerts(e) {
    const files = [...(e.target.files ?? [])]
    setCerts(files.map((file) => {
      const inst = matchInstrument(file.name, instruments)
      return { file, instrument_id: inst?.id ?? '', lab_id: defaultLab, ...parseCertificate(file.name, inst) }
    }))
    setReport(null)
  }
  const setPhoto = (n, k, v) => setPhotos(photos.map((p, i) => (i === n ? { ...p, [k]: v } : p)))
  const setCert = (n, k, v) => setCerts(certs.map((c, i) => (i === n ? { ...c, [k]: v } : c)))

  async function addLab(e) {
    e.preventDefault()
    if (!newLab.trim()) return
    const { data } = await supabase.from('labs').insert({ company_id: company.id, name: newLab.trim() }).select().single()
    if (data) {
      setLabs([...labs, data].sort((a, b) => a.name.localeCompare(b.name)))
      setDefaultLab(data.id)
      setCerts(certs.map((c) => (c.lab_id ? c : { ...c, lab_id: data.id })))
      setNewLab('')
    }
  }

  async function run() {
    setBusy(true)
    const done = { photos: 0, certs: 0, errors: [] }

    for (const p of photos) {
      if (!p.instrument_id) continue
      const path = `${company.id}/${p.instrument_id}/${Date.now()}-${safeFileName(p.file.name)}`
      const up = await supabase.storage.from('photos').upload(path, p.file, { upsert: true })
      if (up.error) { done.errors.push(`${p.file.name}: ${up.error.message}`); continue }
      await supabase.from('instruments').update({ photo_path: path }).eq('id', p.instrument_id)
      done.photos++
    }

    // Oudste certificaten eerst, zodat de nieuwste de status bepaalt
    const ordered = certs.filter((c) => c.instrument_id && c.performed_on)
      .sort((a, b) => a.performed_on.localeCompare(b.performed_on))
    for (const c of ordered) {
      const path = `${company.id}/${c.instrument_id}/${Date.now()}-${safeFileName(c.file.name)}`
      const up = await supabase.storage.from('certificates').upload(path, c.file)
      if (up.error) { done.errors.push(`${c.file.name}: ${up.error.message}`); continue }
      const { error } = await supabase.from('calibrations').insert({
        company_id: company.id,
        instrument_id: c.instrument_id,
        kind: 'external',
        lab_id: c.lab_id || null,
        performed_on: c.performed_on,
        result: c.result,
        certificate_number: c.certificate_number || null,
        certificate_path: path,
        locked: lock,
        approved_by: lock ? user.id : null,
        approved_at: lock ? new Date().toISOString() : null,
      })
      if (error) done.errors.push(`${c.file.name}: ${error.message}`)
      else done.certs++
    }
    setBusy(false)
    setReport(done)
    setPhotos([]); setCerts([])
  }

  const unmatched = photos.filter((p) => !p.instrument_id).length + certs.filter((c) => !c.instrument_id).length

  return (
    <div className="max-w-5xl space-y-5">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate hover:text-graphite">
        <Icon name="back" size={16} /> Terug
      </button>
      <h1 className="text-2xl font-bold md:text-3xl">Foto's en certificaten koppelen</h1>
      <p className="max-w-prose text-slate">
        Kies meerdere bestanden tegelijk. De app koppelt ze aan het juiste meetmiddel als de bestandsnaam met de code begint, bijvoorbeeld <span className="condensed font-bold">D01.jpg</span> of <span className="condensed font-bold">D01_2026-03-12_CERT-1234.pdf</span>.
      </p>

      {report && (
        <div className="panel p-5">
          <h2 className="text-lg font-bold">{report.photos} foto's en {report.certs} certificaten gekoppeld</h2>
          {report.errors.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm text-bad">{report.errors.map((e) => <li key={e}>{e}</li>)}</ul>
          )}
          <button onClick={() => navigate('/meetmiddelen')} className="btn-primary mt-4">Naar meetmiddelen</button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="panel flex cursor-pointer items-center gap-3 border-dashed p-5 hover:border-machine">
          <Icon name="upload" />
          <span><span className="block font-medium">Foto's kiezen</span><span className="text-sm text-slate">JPG of PNG, één per meetmiddel</span></span>
          <input type="file" accept="image/*" multiple className="sr-only" onChange={pickPhotos} />
        </label>
        <label className="panel flex cursor-pointer items-center gap-3 border-dashed p-5 hover:border-machine">
          <Icon name="file" />
          <span><span className="block font-medium">Certificaten kiezen</span><span className="text-sm text-slate">PDF of foto van het certificaat</span></span>
          <input type="file" accept="application/pdf,image/*" multiple className="sr-only" onChange={pickCerts} />
        </label>
      </div>

      {photos.length > 0 && (
        <section className="panel overflow-x-auto">
          <h2 className="border-b border-rule px-4 py-3 font-bold">Foto's ({photos.length})</h2>
          <table className="w-full min-w-[520px] text-left text-sm">
            <tbody className="divide-y divide-rule">
              {photos.map((p, n) => (
                <tr key={n}>
                  <td className="px-4 py-2">{p.file.name}</td>
                  <td className="px-4 py-2">
                    <InstrumentSelect instruments={instruments} value={p.instrument_id} onChange={(v) => setPhoto(n, 'instrument_id', v)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {certs.length > 0 && (
        <section className="panel overflow-x-auto">
          <div className="flex flex-wrap items-end gap-3 border-b border-rule px-4 py-3">
            <h2 className="flex-1 font-bold">Certificaten ({certs.length})</h2>
            <div>
              <label className="label" htmlFor="deflab">Lab voor alle regels</label>
              <select id="deflab" className="field py-1.5 text-sm" value={defaultLab}
                onChange={(e) => { setDefaultLab(e.target.value); setCerts(certs.map((c) => ({ ...c, lab_id: e.target.value }))) }}>
                <option value="">Geen lab</option>
                {labs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <form onSubmit={addLab} className="flex items-end gap-2">
              <div>
                <label className="label" htmlFor="newlab">Nieuw lab</label>
                <input id="newlab" className="field py-1.5 text-sm" value={newLab} onChange={(e) => setNewLab(e.target.value)} />
              </div>
              <button className="btn-ghost py-1.5 text-sm">Toevoegen</button>
            </form>
          </div>
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="text-slate">
              <tr className="border-b border-rule">
                <th className="px-4 py-2 font-medium">Bestand</th>
                <th className="px-2 py-2 font-medium">Meetmiddel</th>
                <th className="px-2 py-2 font-medium">Datum</th>
                <th className="px-2 py-2 font-medium">Certificaatnummer</th>
                <th className="px-2 py-2 font-medium">Lab</th>
                <th className="px-4 py-2 font-medium">Resultaat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {certs.map((c, n) => (
                <tr key={n}>
                  <td className="max-w-48 truncate px-4 py-2" title={c.file.name}>{c.file.name}</td>
                  <td className="px-2 py-2"><InstrumentSelect instruments={instruments} value={c.instrument_id} onChange={(v) => setCert(n, 'instrument_id', v)} /></td>
                  <td className="px-2 py-2"><input type="date" className="field py-1.5 text-sm" value={c.performed_on} onChange={(e) => setCert(n, 'performed_on', e.target.value)} /></td>
                  <td className="px-2 py-2"><input className="field py-1.5 text-sm" value={c.certificate_number} onChange={(e) => setCert(n, 'certificate_number', e.target.value)} /></td>
                  <td className="px-2 py-2">
                    <select className="field py-1.5 text-sm" value={c.lab_id} onChange={(e) => setCert(n, 'lab_id', e.target.value)} aria-label="Lab">
                      <option value="">Geen lab</option>
                      {labs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <select className={`field py-1.5 text-sm font-semibold ${c.result === 'pass' ? 'text-ok' : 'text-bad'}`} value={c.result} onChange={(e) => setCert(n, 'result', e.target.value)} aria-label="Resultaat">
                      <option value="pass">Goedgekeurd</option>
                      <option value="fail">Buiten tolerantie</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <label className="flex items-center gap-2 border-t border-rule px-4 py-3 text-sm">
            <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} />
            Goedkeuren en vergrendelen
          </label>
        </section>
      )}

      {(photos.length > 0 || certs.length > 0) && (
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={run} disabled={busy} className="btn-primary">
            {busy ? 'Bezig met koppelen…' : 'Bestanden koppelen'}
          </button>
          {unmatched > 0 && <span className="text-sm text-warn">{unmatched} bestand(en) zonder meetmiddel worden overgeslagen.</span>}
        </div>
      )}
    </div>
  )
}

function InstrumentSelect({ instruments, value, onChange }) {
  return (
    <select className={`field py-1.5 text-sm ${value ? '' : 'border-warn'}`} value={value} onChange={(e) => onChange(e.target.value)} aria-label="Meetmiddel">
      <option value="">Niet gekoppeld</option>
      {instruments.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
    </select>
  )
}
