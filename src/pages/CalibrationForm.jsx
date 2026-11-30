import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { fetchInstruments, fetchLabs, safeFileName } from '../lib/data'
import { addMonths, todayStr } from '../lib/status'
import Icon from '../components/Icon'

export default function CalibrationForm() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { company, user } = useAuth()
  const [instruments, setInstruments] = useState([])
  const [labs, setLabs] = useState([])
  const [form, setForm] = useState({
    instrument_id: params.get('m') ?? '', kind: 'external', lab_id: '', performed_on: todayStr(),
    result: 'pass', certificate_number: '', next_due: '', notes: '', lock: true,
  })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchInstruments().then(setInstruments)
    fetchLabs().then((l) => { setLabs(l) })
  }, [])

  const inst = useMemo(() => instruments.find((i) => i.id === form.instrument_id), [instruments, form.instrument_id])

  // Lab voorselecteren als het meetmiddel bij een lab is
  useEffect(() => {
    if (inst?.current_lab_id && !form.lab_id) setForm((f) => ({ ...f, lab_id: inst.current_lab_id }))
  }, [inst]) // eslint-disable-line react-hooks/exhaustive-deps

  const proposedNext = inst && form.performed_on && form.result === 'pass'
    ? addMonths(form.performed_on, inst.interval_months) : ''

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(null)
    let certificate_path = null
    if (file) {
      certificate_path = `${company.id}/${form.instrument_id}/${Date.now()}-${safeFileName(file.name)}`
      const up = await supabase.storage.from('certificates').upload(certificate_path, file)
      if (up.error) { setError('Het certificaat kon niet worden geüpload: ' + up.error.message); setBusy(false); return }
    }
    const { error } = await supabase.from('calibrations').insert({
      company_id: company.id,
      instrument_id: form.instrument_id,
      kind: form.kind,
      lab_id: form.kind === 'external' ? form.lab_id || null : null,
      performed_on: form.performed_on,
      result: form.result,
      certificate_number: form.certificate_number || null,
      certificate_path,
      next_due: form.result === 'pass' ? (form.next_due || proposedNext || null) : null,
      notes: form.notes || null,
      locked: form.lock,
      approved_by: form.lock ? user.id : null,
      approved_at: form.lock ? new Date().toISOString() : null,
    })
    if (error) { setError(error.message); setBusy(false); return }
    navigate(`/m/${inst.code}`, { replace: true })
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5">
      <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate hover:text-graphite">
        <Icon name="back" size={16} /> Terug
      </button>
      <h1 className="text-2xl font-bold">Kalibratie registreren</h1>

      <fieldset className="panel grid gap-4 p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label" htmlFor="inst">Meetmiddel</label>
          <select id="inst" required className="field" value={form.instrument_id} onChange={set('instrument_id')}>
            <option value="">Kies een meetmiddel</option>
            {instruments.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
          </select>
        </div>
        <div>
          <span className="label">Soort</span>
          <div className="flex gap-2">
            {[['external', 'Extern lab'], ['internal', 'Interne controle']].map(([v, l]) => (
              <label key={v} className={`btn flex-1 cursor-pointer border ${form.kind === v ? 'border-machine bg-machine/10 text-machine' : 'border-rule bg-plate'}`}>
                <input type="radio" name="kind" value={v} checked={form.kind === v} onChange={set('kind')} className="sr-only" />{l}
              </label>
            ))}
          </div>
        </div>
        {form.kind === 'external' && (
          <div>
            <label className="label" htmlFor="lab">Kalibratielab</label>
            <select id="lab" className="field" value={form.lab_id} onChange={set('lab_id')}>
              <option value="">Kies een lab</option>
              {labs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="label" htmlFor="date">Kalibratiedatum</label>
          <input id="date" type="date" required className="field" value={form.performed_on} onChange={set('performed_on')} />
        </div>
        <div>
          <span className="label">Resultaat</span>
          <div className="flex gap-2">
            {[['pass', 'Binnen tolerantie', 'border-ok bg-ok/10 text-ok'], ['fail', 'Buiten tolerantie', 'border-bad bg-bad/10 text-bad']].map(([v, l, c]) => (
              <label key={v} className={`btn flex-1 cursor-pointer border text-sm ${form.result === v ? c : 'border-rule bg-plate'}`}>
                <input type="radio" name="result" value={v} checked={form.result === v} onChange={set('result')} className="sr-only" />{l}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="cert">Certificaatnummer</label>
          <input id="cert" className="field" value={form.certificate_number} onChange={set('certificate_number')} />
        </div>
        {form.result === 'pass' && (
          <div>
            <label className="label" htmlFor="next">Volgende kalibratie</label>
            <input id="next" type="date" className="field" value={form.next_due || proposedNext} onChange={set('next_due')} />
            {inst && <p className="mt-1 text-sm text-slate">Op basis van de termijn van {inst.interval_months} maanden.</p>}
          </div>
        )}
        <div className="md:col-span-2">
          <label className="label" htmlFor="file">Certificaat (PDF of foto)</label>
          <input id="file" type="file" accept="application/pdf,image/*" className="field" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="notes">Opmerkingen</label>
          <textarea id="notes" rows={2} className="field" value={form.notes} onChange={set('notes')} />
        </div>
        <label className="flex items-start gap-3 md:col-span-2">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={form.lock} onChange={set('lock')} />
          <span>
            <span className="font-medium">Goedkeuren en vergrendelen</span>
            <span className="block text-sm text-slate">Daarna kan deze registratie en het certificaat niet meer worden gewijzigd. Zo blijft je auditdossier betrouwbaar.</span>
          </span>
        </label>
      </fieldset>

      {form.result === 'fail' && (
        <p className="rounded-md bg-bad/10 p-3 text-sm text-bad">Het meetmiddel wordt automatisch op rood gezet en afgekeurd.</p>
      )}
      {error && <p className="rounded-md bg-bad/10 p-3 text-sm text-bad">{error}</p>}
      <div className="flex gap-2">
        <button disabled={busy || !form.instrument_id} className="btn-primary">Kalibratie opslaan</button>
        <button type="button" onClick={() => navigate(-1)} className="btn-ghost">Annuleren</button>
      </div>
    </form>
  )
}
