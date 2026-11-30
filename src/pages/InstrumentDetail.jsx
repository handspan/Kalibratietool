import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { fetchInstrumentByCode, fetchLabs, logActivity, signedUrl, safeFileName, INSTRUMENT_SELECT } from '../lib/data'
import { statusOf, STATUS, statusReason, formatDate } from '../lib/status'
import Icon from '../components/Icon'

const ACTION_LABELS = {
  aangemaakt: 'Toegevoegd',
  kalibratie: 'Kalibratie geregistreerd',
  interne_controle: 'Interne controle geregistreerd',
  status: 'Status gewijzigd',
  uitgeleend: 'Uitgeleend',
  teruggebracht: 'Teruggebracht',
  afgekeurd: 'Afgekeurd',
  naar_lab: 'Naar kalibratielab gestuurd',
  vrijgegeven: 'Weer vrijgegeven',
}
const STATUS_NL = { active: 'in gebruik', in_calibration: 'bij lab', rejected: 'afgekeurd', retired: 'buiten gebruik' }

export default function InstrumentDetail() {
  const { code } = useParams()
  const navigate = useNavigate()
  const { isAdmin, profile, company } = useAuth()
  const [inst, setInst] = useState(undefined)
  const [photo, setPhoto] = useState(null)
  const [cals, setCals] = useState([])
  const [log, setLog] = useState([])
  const [labs, setLabs] = useState([])
  const [dialog, setDialog] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const i = await fetchInstrumentByCode(decodeURIComponent(code)).catch(() => null)
    setInst(i)
    if (!i) return
    signedUrl('photos', i.photo_path).then(setPhoto)
    const [{ data: c }, { data: l }] = await Promise.all([
      supabase.from('calibrations').select('*, labs(name)').eq('instrument_id', i.id).order('performed_on', { ascending: false }),
      supabase.from('activity_log').select('*, profiles:user_id(full_name)').eq('instrument_id', i.id).order('created_at', { ascending: false }).limit(30),
    ])
    setCals(c ?? []); setLog(l ?? [])
  }, [code])

  useEffect(() => { load() }, [load])
  useEffect(() => { if (isAdmin) fetchLabs().then(setLabs) }, [isAdmin])

  async function update(fields, action, details) {
    setBusy(true)
    const { error } = await supabase.from('instruments').update(fields).eq('id', inst.id).select(INSTRUMENT_SELECT).single()
    if (!error && action) await logActivity(company.id, inst.id, action, details)
    setBusy(false); setDialog(null)
    if (error) alert('Opslaan is niet gelukt: ' + error.message)
    load()
  }

  async function replacePhoto(file) {
    setBusy(true)
    const old = inst.photo_path
    const path = `${company.id}/${inst.id}/${Date.now()}-${safeFileName(file.name)}`
    const up = await supabase.storage.from('photos').upload(path, file)
    if (up.error) { setBusy(false); alert('Uploaden is niet gelukt: ' + up.error.message); return }
    await supabase.from('instruments').update({ photo_path: path }).eq('id', inst.id)
    if (old) await supabase.storage.from('photos').remove([old])
    setBusy(false)
    load()
  }

  async function removePhoto() {
    if (!confirm('Foto verwijderen?')) return
    setBusy(true)
    const old = inst.photo_path
    await supabase.from('instruments').update({ photo_path: null }).eq('id', inst.id)
    if (old) await supabase.storage.from('photos').remove([old])
    setBusy(false); setPhoto(null)
    load()
  }

  async function openCertificate(path) {
    const url = await signedUrl('certificates', path)
    if (url) window.open(url, '_blank', 'noopener')
  }

  if (inst === undefined) return <p className="text-slate">Laden…</p>
  if (inst === null) {
    return (
      <div className="mx-auto max-w-md panel p-6 text-center">
        <h1 className="text-xl font-bold">Code {decodeURIComponent(code)} niet gevonden</h1>
        <p className="mt-1 text-slate">Dit meetmiddel staat niet in jullie overzicht. Controleer de sticker of scan opnieuw.</p>
        <Link to="/scannen" className="btn-primary mt-5">Opnieuw scannen</Link>
      </div>
    )
  }

  const s = statusOf(inst)
  const st = STATUS[s]
  const me = profile?.full_name || profile?.email

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate hover:text-graphite">
        <Icon name="back" size={16} /> Terug
      </button>

      {/* Statusband: het belangrijkste antwoord in één oogopslag */}
      <section className="overflow-hidden rounded-lg text-white" style={{ background: st.color }}>
        <div className="p-5 md:p-7">
          <div className="condensed text-[2.6rem] font-extrabold uppercase leading-none md:text-6xl">{st.use}</div>
          <p className="mt-2 text-lg font-medium text-white/90">{statusReason(inst)}</p>
        </div>
        <div className="flex items-center justify-between gap-4 bg-black/15 px-5 py-3 md:px-7">
          <div className="min-w-0">
            <div className="truncate text-lg font-bold">{inst.name}</div>
            <div className="text-sm text-white/80">{[inst.manufacturer, inst.model].filter(Boolean).join(' ') || inst.category}</div>
          </div>
          <div className="condensed shrink-0 text-3xl font-extrabold tracking-wide">{inst.code}</div>
        </div>
      </section>

      {inst.borrowed_by && (
        <p className="panel px-4 py-3">In gebruik bij <strong>{inst.borrowed_by}</strong> sinds {formatDate(inst.borrowed_at)}.</p>
      )}

      {/* Acties */}
      <div className="flex flex-wrap gap-2">
        {inst.status === 'active' && (inst.borrowed_by ? (
          <button disabled={busy} className="btn-ghost" onClick={() => update({ borrowed_by: null, borrowed_at: null })}>Terugbrengen</button>
        ) : (
          <button disabled={busy} className="btn-ghost" onClick={() => update({ borrowed_by: me, borrowed_at: new Date().toISOString() })}>Uitlenen aan mij</button>
        ))}
        {isAdmin && inst.status === 'active' && (
          <button className="btn-ghost" onClick={() => setDialog('lab')}><Icon name="truck" size={18} /> Naar kalibratie sturen</button>
        )}
        {isAdmin && (
          <Link to={`/kalibraties/nieuw?m=${inst.id}`} className="btn-primary"><Icon name="plus" size={18} /> Kalibratie registreren</Link>
        )}
        {isAdmin && inst.status === 'rejected' && (
          <button disabled={busy} className="btn-ghost" onClick={() => update({ status: 'active' }, 'vrijgegeven', null)}>Weer vrijgeven</button>
        )}
        {inst.status !== 'rejected' && inst.status !== 'retired' && (
          <button className="btn-danger" onClick={() => setDialog('reject')}>Afkeuren</button>
        )}
      </div>

      {dialog === 'reject' && (
        <RejectDialog busy={busy} onCancel={() => setDialog(null)}
          onConfirm={(reason) => update({ status: 'rejected', borrowed_by: null, borrowed_at: null }, 'afgekeurd', { reden: reason })} />
      )}
      {dialog === 'lab' && (
        <LabDialog labs={labs} busy={busy} onCancel={() => setDialog(null)}
          onConfirm={(lab) => update({ status: 'in_calibration', current_lab_id: lab.id, borrowed_by: null, borrowed_at: null }, 'naar_lab', { lab: lab.name })} />
      )}

      <div className="grid gap-5 md:grid-cols-[220px_1fr]">
        <div>
          <div className="panel flex aspect-square items-center justify-center overflow-hidden">
            {photo ? <img src={photo} alt={inst.name} className="h-full w-full object-cover" /> : <span className="text-sm text-slate">Geen foto</span>}
          </div>
          {isAdmin && (
            <div className="mt-2 flex items-center justify-between gap-2 text-sm">
              <label className="cursor-pointer font-semibold text-machine hover:underline">
                {busy ? 'Bezig…' : inst.photo_path ? 'Foto vervangen' : 'Foto toevoegen'}
                <input type="file" accept="image/*" className="sr-only" disabled={busy}
                  onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) replacePhoto(f) }} />
              </label>
              {inst.photo_path && <button onClick={removePhoto} disabled={busy} className="text-bad hover:underline">Verwijderen</button>}
            </div>
          )}
        </div>
        <dl className="panel grid grid-cols-2 gap-x-4 gap-y-3 p-4 text-[15px]">
          <Field k="Laatste kalibratie" v={formatDate(inst.last_calibration)} />
          <Field k="Volgende kalibratie" v={formatDate(inst.next_due)} />
          <Field k="Termijn" v={`${inst.interval_months} maanden`} />
          <Field k="Bij lab" v={inst.labs?.name} />
          <Field k="Serienummer" v={inst.serial_number} />
          <Field k="Meetbereik" v={inst.measuring_range} />
          <Field k="Tolerantie" v={inst.tolerance} />
          <Field k="Locatie" v={inst.locations?.name} />
          <Field k="Verantwoordelijke" v={inst.responsible} />
          <Field k="Categorie" v={inst.category} />
        </dl>
      </div>

      {isAdmin && (
        <div className="flex flex-wrap gap-2">
          <Link to={`/meetmiddelen/${inst.id}/bewerken`} className="btn-ghost">Gegevens bewerken</Link>
          <Link to={`/labels?ids=${inst.id}`} className="btn-ghost"><Icon name="print" size={18} /> Label printen</Link>
        </div>
      )}

      <section className="panel">
        <h2 className="border-b border-rule px-4 py-3 font-bold">Kalibraties en certificaten</h2>
        {cals.length === 0 ? <p className="px-4 py-5 text-slate">Nog geen kalibraties geregistreerd.</p> : (
          <ul className="divide-y divide-rule">
            {cals.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="tabular w-28 font-medium">{formatDate(c.performed_on)}</span>
                <span className={`font-semibold ${c.result === 'pass' ? 'text-ok' : 'text-bad'}`}>
                  {c.result === 'pass' ? 'Goedgekeurd' : 'Buiten tolerantie'}
                </span>
                <span className="flex-1 text-sm text-slate">
                  {c.kind === 'internal' ? 'Interne controle' : c.labs?.name || 'Extern lab'}
                  {c.certificate_number ? ` · certificaat ${c.certificate_number}` : ''}
                </span>
                {c.locked && <Icon name="lock" size={16} className="text-slate" />}
                {c.certificate_path && (
                  <button onClick={() => openCertificate(c.certificate_path)} className="flex items-center gap-1 text-sm font-semibold text-machine hover:underline">
                    <Icon name="file" size={16} /> Certificaat
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2 className="border-b border-rule px-4 py-3 font-bold">Historie</h2>
        <ol className="space-y-3 px-4 py-4">
          {log.map((l) => (
            <li key={l.id} className="flex gap-3 text-[15px]">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-rule" />
              <div>
                <div>
                  <span className="font-medium">{ACTION_LABELS[l.action] || l.action}</span>
                  {l.action === 'status' && l.details && ` van ${STATUS_NL[l.details.van] ?? l.details.van} naar ${STATUS_NL[l.details.naar] ?? l.details.naar}`}
                  {l.details?.reden && `: ${l.details.reden}`}
                  {l.details?.lab && `: ${l.details.lab}`}
                  {l.details?.door && ` (${l.details.door})`}
                </div>
                <div className="text-sm text-slate">
                  {new Date(l.created_at).toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' })}
                  {l.profiles?.full_name ? ` · ${l.profiles.full_name}` : ''}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function Field({ k, v }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-slate">{k}</dt>
      <dd className="truncate font-medium">{v || '—'}</dd>
    </div>
  )
}

function RejectDialog({ onConfirm, onCancel, busy }) {
  const [reason, setReason] = useState('')
  return (
    <form onSubmit={(e) => { e.preventDefault(); onConfirm(reason) }} className="panel border-bad/40 p-4">
      <label className="label" htmlFor="reason">Waarom keur je dit meetmiddel af?</label>
      <input id="reason" required autoFocus className="field" placeholder="Bijv. gevallen, bek beschadigd"
        value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="mt-3 flex gap-2">
        <button disabled={busy} className="btn btn-danger">Afkeuren</button>
        <button type="button" onClick={onCancel} className="btn-ghost">Annuleren</button>
      </div>
    </form>
  )
}

function LabDialog({ labs, onConfirm, onCancel, busy }) {
  const [labId, setLabId] = useState(labs[0]?.id ?? '')
  if (labs.length === 0) {
    return (
      <div className="panel p-4">
        <p>Er zijn nog geen kalibratielabs. Voeg ze toe bij <Link to="/instellingen" className="font-semibold text-machine underline">Instellingen</Link>.</p>
        <button onClick={onCancel} className="btn-ghost mt-3">Sluiten</button>
      </div>
    )
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); onConfirm(labs.find((l) => l.id === labId)) }} className="panel p-4">
      <label className="label" htmlFor="lab">Naar welk lab gaat het?</label>
      <select id="lab" className="field" value={labId} onChange={(e) => setLabId(e.target.value)}>
        {labs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
      <div className="mt-3 flex gap-2">
        <button disabled={busy} className="btn-primary">Versturen</button>
        <button type="button" onClick={onCancel} className="btn-ghost">Annuleren</button>
      </div>
    </form>
  )
}
