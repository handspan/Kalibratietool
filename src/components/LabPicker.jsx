import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Kies een lab uit de vaste lijst (fabrikanten en onafhankelijke labs) of vul zelf een lab in.
export default function LabPicker({ companyId, existing = [], onAdded, compact = false }) {
  const [catalog, setCatalog] = useState([])
  const [choice, setChoice] = useState('')
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '' })
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase.from('lab_catalog').select('*').order('sort').then(({ data }) => setCatalog(data ?? []))
  }, [])

  const taken = new Set(existing.map((l) => l.catalog_id).filter(Boolean))
  const available = catalog.filter((c) => !taken.has(c.id))
  const picked = catalog.find((c) => c.id === choice)

  async function add(e) {
    e.preventDefault()
    setError(null)
    const row = picked
      ? { name: picked.name, website: picked.website, catalog_id: picked.id, notes: picked.scope }
      : { name: form.name.trim(), contact_person: form.contact_person || null, email: form.email || null, phone: form.phone || null }
    if (!row.name) return
    if (picked) Object.assign(row, { contact_person: form.contact_person || null, email: form.email || null, phone: form.phone || null })
    const { data, error } = await supabase.from('labs').insert({ ...row, company_id: companyId }).select().single()
    if (error) { setError(error.message); return }
    setChoice(''); setForm({ name: '', contact_person: '', email: '', phone: '' })
    onAdded?.(data)
  }

  const group = (kind) => available.filter((c) => c.kind === kind)

  return (
    <form onSubmit={add} className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1">
          <label className="label" htmlFor="labpick">Lab kiezen</label>
          <select id="labpick" className={`field ${compact ? 'py-1.5 text-sm' : ''}`} value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="">Zelf een lab invullen</option>
            <optgroup label="Fabrikanten (kalibratie door de fabrikant)">
              {group('fabrikant').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
            <optgroup label="Onafhankelijke kalibratielabs">
              {group('onafhankelijk').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          </select>
        </div>
        {!picked && (
          <div className="min-w-48 flex-1">
            <label className="label" htmlFor="labname">Naam lab</label>
            <input id="labname" required className={`field ${compact ? 'py-1.5 text-sm' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
        )}
        <button className={`btn-primary ${compact ? 'py-1.5 text-sm' : ''}`}>Toevoegen</button>
      </div>
      {picked && (
        <p className="text-sm text-slate">
          {picked.scope}{picked.notes ? `. ${picked.notes}` : ''}.
          {picked.website && <> <a href={picked.website} target="_blank" rel="noreferrer" className="text-machine underline">Website</a></>}
        </p>
      )}
      {!compact && (
        <div className="flex flex-wrap gap-2">
          {[['contact_person', 'Contactpersoon', 'text'], ['email', 'E-mail', 'email'], ['phone', 'Telefoon', 'text']].map(([k, l, t]) => (
            <div key={k} className="min-w-40 flex-1">
              <label className="label" htmlFor={`lab-${k}`}>{l} <span className="font-normal">(optioneel)</span></label>
              <input id={`lab-${k}`} type={t} className="field" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            </div>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-bad">{error}</p>}
    </form>
  )
}
