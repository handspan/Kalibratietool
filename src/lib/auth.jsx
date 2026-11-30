import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(undefined)
  const [company, setCompany] = useState(null)

  const loadProfile = useCallback(async (user) => {
    if (!user) { setProfile(null); setCompany(null); return }
    const { data } = await supabase
      .from('profiles').select('*, companies(*)').eq('id', user.id).maybeSingle()
    setProfile(data ?? null)
    setCompany(data?.companies ?? null)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      loadProfile(data.session?.user)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // Profiel buiten de callback laden om een deadlock in supabase-js te voorkomen
      setTimeout(() => loadProfile(s?.user), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    company,
    isAdmin: profile?.role === 'admin',
    loading: session === undefined || (session && profile === undefined),
    refresh: () => loadProfile(session?.user),
    signOut: () => supabase.auth.signOut(),
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
