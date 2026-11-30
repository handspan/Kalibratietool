import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setMessage(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMessage({ type: 'error', text: 'Inloggen lukt niet. Controleer je e-mailadres en wachtwoord.' })
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: window.location.origin },
      })
      if (error) setMessage({ type: 'error', text: error.message })
      else if (!data.session) setMessage({ type: 'info', text: 'Bijna klaar. Klik op de link in de e-mail die we je hebben gestuurd en log daarna in.' })
    }
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between bg-graphite p-8 text-white md:p-14">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <span className="border-b-[3px] border-signal pb-0.5 text-lg font-bold">Kalibratietool</span>
        </div>
        <div className="my-12 max-w-md">
          <h1 className="condensed text-5xl font-extrabold leading-[0.95] md:text-7xl">
            Scan.<br />Groen?<br /><span className="bg-signal px-2 text-graphite">Meten.</span>
          </h1>
          <p className="mt-6 text-lg text-white/75">
            Elk meetmiddel een sticker. Iedereen op de vloer ziet in twee tellen of het nog gebruikt mag worden, en de audit staat met één klik klaar.
          </p>
        </div>
        <div className="flex gap-2" aria-hidden="true">
          {['var(--color-ok)', 'var(--color-warn)', 'var(--color-bad)'].map((c) => (
            <span key={c} className="h-2 w-14 rounded-full" style={{ background: c }} />
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center p-6 md:p-14">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h2 className="text-2xl font-bold">{mode === 'login' ? 'Inloggen' : 'Account aanmaken'}</h2>
          <p className="mt-1 text-slate">
            {mode === 'login' ? 'Welkom terug.' : 'Gratis starten, binnen een uur ingericht.'}
          </p>
          <div className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="email">E-mailadres</label>
              <input id="email" type="email" required autoComplete="email" className="field"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pw">Wachtwoord</label>
              <input id="pw" type="password" required minLength={8}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="field"
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>
          {message && (
            <p className={`mt-4 rounded-md p-3 text-sm ${message.type === 'error' ? 'bg-bad/10 text-bad' : 'bg-ok/10 text-ok'}`}>
              {message.text}
            </p>
          )}
          <button disabled={busy} className="btn-primary mt-6 w-full">
            {mode === 'login' ? 'Inloggen' : 'Account aanmaken'}
          </button>
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(null) }}
            className="mt-4 w-full text-sm text-machine underline-offset-4 hover:underline">
            {mode === 'login' ? 'Nog geen account? Account aanmaken' : 'Al een account? Inloggen'}
          </button>
        </form>
      </section>
    </div>
  )
}
