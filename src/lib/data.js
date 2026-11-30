import { supabase } from './supabase'

export const INSTRUMENT_SELECT = '*, locations(name), labs:current_lab_id(name)'

export async function fetchInstruments() {
  const { data, error } = await supabase
    .from('instruments').select(INSTRUMENT_SELECT).order('code')
  if (error) throw error
  return data
}

export async function fetchInstrumentByCode(code) {
  const { data, error } = await supabase
    .from('instruments').select(INSTRUMENT_SELECT)
    .ilike('code', code.trim()).maybeSingle()
  if (error) throw error
  return data
}

export async function fetchLabs() {
  const { data } = await supabase.from('labs').select('*').order('name')
  return data ?? []
}

export async function fetchLocations() {
  const { data } = await supabase.from('locations').select('*').order('name')
  return data ?? []
}

export async function logActivity(companyId, instrumentId, action, details) {
  await supabase.from('activity_log').insert({
    company_id: companyId, instrument_id: instrumentId, action, details,
  })
}

export async function signedUrl(bucket, path) {
  if (!path) return null
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60)
  return data?.signedUrl ?? null
}

export function safeFileName(name) {
  return name.normalize('NFKD').replace(/[^\w.-]+/g, '_').slice(-80)
}

// Tijdelijke links voor de foto's van een lijst meetmiddelen in één keer ophalen
export async function signedThumbs(items) {
  const paths = items.map((i) => i.photo_path).filter(Boolean)
  if (!paths.length) return {}
  const { data } = await supabase.storage.from('photos').createSignedUrls(paths, 60 * 60)
  const byPath = Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]))
  return Object.fromEntries(items.filter((i) => byPath[i.photo_path]).map((i) => [i.id, byPath[i.photo_path]]))
}
