import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import LabPicker from '../components/LabPicker'

export default function Settings() {
  const { company, refresh, user } = useAuth()
  const [name, setName] = useState(company?.name ?? '')
  const [saved, setSaved] = useState(false)

  async function saveCompany(e) {
    e.preventDefault()
    await supabase.from('companies').update({ name }).eq('id', company.id)
    await refresh()
    setSaved(true); setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold md:text-3xl">Instellingen</h1>

      <form onSubmit={saveCompany} className="panel flex flex-wrap items-end gap-3 p-5">
        <div className="min-w-60 flex-1">
          <label className="label" htmlFor="cn">Bedrijfsnaam</label>
          <input id="cn" required className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button className="btn-primary">{saved ? 'Opgeslagen' : 'Opslaan'}</button>
      </form>

      <Labs companyId={company.id} />

      <SimpleList
        title="Locaties"
        intro="Afdelingen, hallen of kasten waar meetmiddelen liggen."
        table="locations"
        companyId={company.id}
        fields={[{ key: 'name', label: 'Naam locatie', required: true }]}
        render={(l) => <span className="font-medium">{l.name}</span>}
      />

      <Team companyId={company.id} myId={user.id} />
    </div>
  )
}

function SimpleList({ title, intro, table, companyId, fields, render }) {
  const [rows, setRows] = useState([])
  const empty = Object.fromEntries(fields.map((f) => [f.key, '']))
  const [form, setForm] = useState(empty)
  const [error, setError] = useState(null)

  const load = () => supabase.from(table).select('*').order('name').then(({ data }) => setRows(data ?? []))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function add(e) {
    e.preventDefault()
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v || null]))
    const { error } = await supabase.from(table).insert({ ...payload, company_id: companyId })
    if (error) setError(error.message)
    else { setForm(empty); setError(null); load() }
  }
  async function remove(id) {
    if (!confirm('Verwijderen?')) return
    await supabase.from(table).delete().eq('id', id)
    load()
  }

  return (
    <section className="panel">
      <div className="border-b border-rule px-5 py-4">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-sm text-slate">{intro}</p>
      </div>
      {rows.length > 0 && (
        <ul className="divide-y divide-rule">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-5 py-2.5">
              <span className="flex min-w-0 flex-1 flex-col md:flex-row md:items-baseline md:gap-3">{render(r)}</span>
              <button onClick={() => remove(r.id)} className="text-sm text-bad hover:underline">Verwijderen</button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex flex-wrap items-end gap-2 border-t border-rule bg-steel/40 px-5 py-4">
        {fields.map((f) => (
          <div key={f.key} className="min-w-40 flex-1">
            <label className="label" htmlFor={`${table}-${f.key}`}>{f.label}</label>
            <input id={`${table}-${f.key}`} type={f.type ?? 'text'} required={f.required} className="field"
              value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
          </div>
        ))}
        <button className="btn-primary">Toevoegen</button>
        {error && <p className="w-full text-sm text-bad">{error}</p>}
      </form>
    </section>
  )
}

function Team({ companyId, myId }) {
  const [people, setPeople] = useState([])
  const [invites, setInvites] = useState([])
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [error, setError] = useState(null)

  const load = async () => {
    const [{ data: p }, { data: i }] = await Promise.all([
      supabase.from('profiles').select('*').order('full_name'),
      supabase.from('invites').select('*').order('created_at'),
    ])
    setPeople(p ?? []); setInvites(i ?? [])
  }
  useEffect(() => { load() }, [])

  async function invite(e) {
    e.preventDefault()
    const { error } = await supabase.from('invites').insert({ company_id: companyId, email: email.trim().toLowerCase(), role })
    if (error) setError(error.code === '23505' ? 'Dit e-mailadres is al uitgenodigd.' : error.message)
    else { setEmail(''); setError(null); load() }
  }
  async function changeRole(id, r) {
    await supabase.from('profiles').update({ role: r }).eq('id', id)
    load()
  }
  async function cancelInvite(id) {
    await supabase.from('invites').delete().eq('id', id)
    load()
  }

  return (
    <section className="panel">
      <div className="border-b border-rule px-5 py-4">
        <h2 className="text-lg font-bold">Gebruikers</h2>
        <p className="text-sm text-slate">
          Een beheerder ziet alles. Een medewerker kan alleen scannen, uitlenen en afkeuren. Nodig een collega uit met zijn e-mailadres; hij maakt daarna zelf een account aan op deze website.
        </p>
      </div>
      <ul className="divide-y divide-rule">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="font-medium">{p.full_name || p.email}</span>
              <span className="ml-2 text-sm text-slate">{p.email}</span>
            </span>
            {p.id === myId ? <span className="text-sm text-slate">Beheerder (jij)</span> : (
              <select className="field w-auto py-1.5 text-sm" value={p.role} onChange={(e) => changeRole(p.id, e.target.value)} aria-label={`Rol van ${p.full_name || p.email}`}>
                <option value="admin">Beheerder</option>
                <option value="member">Medewerker</option>
              </select>
            )}
          </li>
        ))}
        {invites.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-slate">
            <span className="flex-1">{i.email} <span className="text-sm">(uitgenodigd als {i.role === 'admin' ? 'beheerder' : 'medewerker'})</span></span>
            <button onClick={() => cancelInvite(i.id)} className="text-sm text-bad hover:underline">Intrekken</button>
          </li>
        ))}
      </ul>
      <form onSubmit={invite} className="flex flex-wrap items-end gap-2 border-t border-rule bg-steel/40 px-5 py-4">
        <div className="min-w-56 flex-1">
          <label className="label" htmlFor="inv">E-mailadres collega</label>
          <input id="inv" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <select className="field w-auto" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Rol">
          <option value="member">Medewerker</option>
          <option value="admin">Beheerder</option>
        </select>
        <button className="btn-primary">Uitnodigen</button>
        {error && <p className="w-full text-sm text-bad">{error}</p>}
      </form>
    </section>
  )
}

function Labs({ companyId }) {
  const [labs, setLabs] = useState([])
  const load = () => supabase.from('labs').select('*').order('name').then(({ data }) => setLabs(data ?? []))
  useEffect(() => { load() }, [])

  async function remove(id) {
    if (!confirm('Dit lab verwijderen? Geregistreerde kalibraties blijven bewaard.')) return
    await supabase.from('labs').delete().eq('id', id)
    load()
  }

  return (
    <section className="panel">
      <div className="border-b border-rule px-5 py-4">
        <h2 className="text-lg font-bold">Kalibratielabs</h2>
        <p className="text-sm text-slate">De labs waar je meetmiddelen naartoe stuurt. Kies uit de lijst met fabrikanten en onafhankelijke labs, of vul zelf een lab in.</p>
      </div>
      {labs.length > 0 && (
        <ul className="divide-y divide-rule">
          {labs.map((l) => (
            <li key={l.id} className="flex items-center gap-3 px-5 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="font-medium">{l.name}</span>
                <span className="block text-sm text-slate">
                  {[l.notes, l.contact_person, l.email, l.phone].filter(Boolean).join(' · ')}
                  {l.website && <> · <a href={l.website} target="_blank" rel="noreferrer" className="text-machine underline">website</a></>}
                </span>
              </span>
              <button onClick={() => remove(l.id)} className="text-sm text-bad hover:underline">Verwijderen</button>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-rule bg-steel/40 px-5 py-4">
        <LabPicker companyId={companyId} existing={labs} onAdded={load} />
      </div>
    </section>
  )
}
