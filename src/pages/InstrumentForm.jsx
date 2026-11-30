import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { fetchLocations, safeFileName } from '../lib/data'
import { CATEGORIES, CATEGORY_EXAMPLES, BRANDS, addMonths } from '../lib/status'
import Icon from '../components/Icon'

const EMPTY = {
  name: '', category: CATEGORIES[0], manufacturer: '', model: '', serial_number: '',
  measuring_range: '', tolerance: '', location_id: '', responsible: '',
  interval_months: 12, warn_days: 30, last_calibration: '', notes: '', status: 'active',
}

export default function InstrumentForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { company } = useAuth()
  const [form, setForm] = useState(EMPTY)
  const [code, setCode] = useState(null)
  const [locations, setLocations] = useState([])
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => { fetchLocations().then(setLocations) }, [])
  useEffect(() => {
    if (!id) return
    supabase.from('instruments').select('*').eq('id', id).single().then(({ data }) => {
      if (!data) return
      setCode(data.code)
      setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, data[k] ?? ''])))
    })
  }, [id])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(null)
    const payload = {
      ...form,
      company_id: company.id,
      location_id: form.location_id || null,
      last_calibration: form.last_calibration || null,
      interval_months: Number(form.interval_months),
      warn_days: Number(form.warn_days),
    }
    // Bij een nieuwe of gewijzigde laatste kalibratie de volgende datum opnieuw berekenen
    payload.next_due = payload.last_calibration ? addMonths(payload.last_calibration, payload.interval_months) : null

    const query = id
      ? supabase.from('instruments').update(payload).eq('id', id).select().single()
      : supabase.from('instruments').insert(payload).select().single()
    const { data, error } = await query
    if (error) { setError(error.message); setBusy(false); return }

    if (photo) {
      const path = `${company.id}/${data.id}/${Date.now()}-${safeFileName(photo.name)}`
      const up = await supabase.storage.from('photos').upload(path, photo, { upsert: true })
      if (!up.error) await supabase.from('instruments').update({ photo_path: path }).eq('id', data.id)
    }
    navigate(`/m/${data.code}`, { replace: true })
  }

  async function remove() {
    if (!confirm('Dit meetmiddel en de hele historie definitief verwijderen? Dit kan niet ongedaan worden gemaakt. Wil je het alleen niet meer gebruiken? Zet de status dan op "Buiten gebruik".')) return
    const { error } = await supabase.from('instruments').delete().eq('id', id)
    if (error) setError(error.message)
    else navigate('/meetmiddelen', { replace: true })
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5">
      <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate hover:text-graphite">
        <Icon name="back" size={16} /> Terug
      </button>
      <h1 className="text-2xl font-bold">{id ? `${code ?? ''} bewerken` : 'Meetmiddel toevoegen'}</h1>
      {!id && <p className="-mt-3 text-slate">De code voor de sticker wordt automatisch toegekend.</p>}

      <fieldset className="panel grid gap-4 p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label" htmlFor="name">Naam</label>
          <input id="name" required className="field" placeholder="Bijv. Digitale schuifmaat 150 mm" value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className="label" htmlFor="cat">Categorie</label>
          <select id="cat" className="field" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <p className="mt-1 text-sm text-slate">{CATEGORY_EXAMPLES[form.category]}</p>
        </div>
        <div>
          <label className="label" htmlFor="sn">Serienummer</label>
          <input id="sn" className="field" value={form.serial_number} onChange={set('serial_number')} />
        </div>
        <div>
          <label className="label" htmlFor="man">Fabrikant</label>
          <input id="man" list="brands" className="field" placeholder="Kies of typ een merk" value={form.manufacturer} onChange={set('manufacturer')} />
          <datalist id="brands">{BRANDS.map((b) => <option key={b.name} value={b.name} />)}</datalist>
        </div>
        <div>
          <label className="label" htmlFor="mod">Type</label>
          <input id="mod" className="field" value={form.model} onChange={set('model')} />
        </div>
        <div>
          <label className="label" htmlFor="range">Meetbereik</label>
          <input id="range" className="field" placeholder="Bijv. 0–150 mm" value={form.measuring_range} onChange={set('measuring_range')} />
        </div>
        <div>
          <label className="label" htmlFor="tol">Tolerantie</label>
          <input id="tol" className="field" placeholder="Bijv. ± 0,02 mm" value={form.tolerance} onChange={set('tolerance')} />
        </div>
      </fieldset>

      <fieldset className="panel grid gap-4 p-5 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="last">Laatste kalibratie</label>
          <input id="last" type="date" className="field" value={form.last_calibration} onChange={set('last_calibration')} />
        </div>
        <div>
          <label className="label" htmlFor="int">Kalibratietermijn (maanden)</label>
          <input id="int" type="number" min="1" max="120" required className="field" value={form.interval_months} onChange={set('interval_months')} />
        </div>
        <div>
          <label className="label" htmlFor="warn">Waarschuwen (dagen vooraf)</label>
          <input id="warn" type="number" min="0" max="365" required className="field" value={form.warn_days} onChange={set('warn_days')} />
        </div>
        <div>
          <label className="label" htmlFor="loc">Locatie</label>
          <select id="loc" className="field" value={form.location_id} onChange={set('location_id')}>
            <option value="">Geen locatie</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="resp">Verantwoordelijke</label>
          <input id="resp" className="field" value={form.responsible} onChange={set('responsible')} />
        </div>
        {id && (
          <div>
            <label className="label" htmlFor="st">Status</label>
            <select id="st" className="field" value={form.status} onChange={set('status')}>
              <option value="active">In gebruik</option>
              <option value="in_calibration">Bij kalibratielab</option>
              <option value="rejected">Afgekeurd</option>
              <option value="retired">Buiten gebruik</option>
            </select>
          </div>
        )}
        <div className="md:col-span-2">
          <label className="label" htmlFor="photo">{id ? 'Foto vervangen (laat leeg om de huidige te houden)' : 'Foto'}</label>
          <input id="photo" type="file" accept="image/*" capture="environment" className="field"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="notes">Opmerkingen</label>
          <textarea id="notes" rows={3} className="field" value={form.notes} onChange={set('notes')} />
        </div>
      </fieldset>

      {error && <p className="rounded-md bg-bad/10 p-3 text-sm text-bad">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={busy} className="btn-primary">{id ? 'Wijzigingen opslaan' : 'Meetmiddel toevoegen'}</button>
        <button type="button" onClick={() => navigate(-1)} className="btn-ghost">Annuleren</button>
        {id && <button type="button" onClick={remove} className="ml-auto text-sm text-bad hover:underline">Verwijderen</button>}
      </div>
    </form>
  )
}
