import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function Onboarding() {
  const { refresh, signOut, user } = useAuth()
  const [invite, setInvite] = useState(undefined)
  const [company, setCompany] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase.rpc('my_invite').then(({ data }) => setInvite(data ?? null))
  }, [])

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(null)
    const { error } = invite
      ? await supabase.rpc('accept_invite', { user_full_name: name })
      : await supabase.rpc('create_company', { company_name: company, user_full_name: name })
    if (error) { setError(error.message); setBusy(false); return }
    await refresh()
  }

  if (invite === undefined) return <div className="p-10 text-slate">Laden…</div>

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="panel w-full max-w-md p-6 md:p-8">
        <h1 className="text-2xl font-bold">{invite ? `Welkom bij ${invite}` : 'Je bedrijf instellen'}</h1>
        <p className="mt-1 text-slate">
          {invite
            ? `Je bent uitgenodigd om mee te werken. Ingelogd als ${user?.email}.`
            : `Ingelogd als ${user?.email}. Je wordt beheerder van dit bedrijf.`}
        </p>
        <div className="mt-6 space-y-4">
          {!invite && (
            <div>
              <label className="label" htmlFor="c">Bedrijfsnaam</label>
              <input id="c" required className="field" value={company} onChange={(e) => setCompany(e.target.value)} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="n">Je naam</label>
            <input id="n" required className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </div>
        {error && <p className="mt-4 rounded-md bg-bad/10 p-3 text-sm text-bad">{error}</p>}
        <button disabled={busy} className="btn-primary mt-6 w-full">{invite ? 'Aan de slag' : 'Bedrijf aanmaken'}</button>
        <button type="button" onClick={signOut} className="mt-3 w-full text-sm text-slate hover:underline">Uitloggen</button>
      </form>
    </div>
  )
}
