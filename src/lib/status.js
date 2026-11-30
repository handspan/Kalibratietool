// Bepaalt de status van een meetmiddel: groen, oranje, rood, bij lab of buiten gebruik.

export const CATEGORIES = [
  'Handmeetmiddelen',
  'Vaste maatvoering',
  '3D-metrologie',
  'Koppel',
  'Sensoren',
  'Overig',
]

export const CATEGORY_EXAMPLES = {
  Handmeetmiddelen: 'Schuifmaat, micrometer, meetklok, hoogtemeter',
  'Vaste maatvoering': 'Eindmaten, kalibers, ringkalibers, draadkalibers',
  '3D-metrologie': 'Meetarm, CMM, laserscanner, lasertracker',
  Koppel: 'Momentsleutel, koppelschroevendraaier',
  Sensoren: 'Accelerometer, drukopnemer, microfoon, impacthamer, krachtopnemer',
  Overig: 'Ruwheidsmeter, hardheidsmeter, waterpas',
}

const DAY = 24 * 60 * 60 * 1000

export function daysUntil(dateStr) {
  if (!dateStr) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(dateStr + 'T00:00:00')
  return Math.round((d - today) / DAY)
}

export function statusOf(inst) {
  if (inst.status === 'retired') return 'off'
  if (inst.status === 'rejected') return 'bad'
  if (inst.status === 'in_calibration') return 'away'
  const days = daysUntil(inst.next_due)
  if (days === null) return 'warn'
  if (days < 0) return 'bad'
  if (days <= (inst.warn_days ?? 30)) return 'warn'
  return 'ok'
}

export const STATUS = {
  ok: { label: 'In orde', use: 'Mag gebruikt worden', color: 'var(--color-ok)', bg: 'bg-ok', text: 'text-ok' },
  warn: { label: 'Verloopt binnenkort', use: 'Mag nog gebruikt worden', color: 'var(--color-warn)', bg: 'bg-warn', text: 'text-warn' },
  bad: { label: 'Niet gebruiken', use: 'Niet gebruiken', color: 'var(--color-bad)', bg: 'bg-bad', text: 'text-bad' },
  away: { label: 'Bij kalibratielab', use: 'Niet beschikbaar', color: 'var(--color-away)', bg: 'bg-away', text: 'text-away' },
  off: { label: 'Buiten gebruik', use: 'Buiten gebruik', color: 'var(--color-off)', bg: 'bg-off', text: 'text-off' },
}

export function statusReason(inst) {
  const s = statusOf(inst)
  const days = daysUntil(inst.next_due)
  if (s === 'off') return 'Dit meetmiddel is buiten gebruik gesteld.'
  if (inst.status === 'rejected') return 'Dit meetmiddel is afgekeurd.'
  if (s === 'away') return 'Dit meetmiddel is weg voor kalibratie.'
  if (days === null) return 'Er is nog geen kalibratie geregistreerd.'
  if (days < 0) return `Kalibratie is ${Math.abs(days)} ${Math.abs(days) === 1 ? 'dag' : 'dagen'} verlopen.`
  if (days === 0) return 'Kalibratie verloopt vandaag.'
  return `Volgende kalibratie over ${days} ${days === 1 ? 'dag' : 'dagen'}.`
}

export function formatDate(d) {
  if (!d) return '—'
  return new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString('nl-NL', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export function addMonths(dateStr, months) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + Number(months))
  return d.toISOString().slice(0, 10)
}

export function todayStr() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

// Merken van meetmiddelen: de fabrikanten uit de lijst met kalibratielabs (zonder onafhankelijke labs)
export const BRANDS = [
  { name: 'Mitutoyo', match: ['mitutoyo'] },
  { name: 'ZEISS', match: ['zeiss'] },
  { name: 'Hexagon', match: ['hexagon', 'leitz', 'brown & sharpe', 'dea'] },
  { name: 'FARO', match: ['faro'] },
  { name: 'Nikon', match: ['nikon'] },
  { name: 'WENZEL', match: ['wenzel'] },
  { name: 'PMT', match: ['pmt'] },
  { name: 'Coord3', match: ['coord3'] },
  { name: 'Creaform', match: ['creaform'] },
  { name: 'Renishaw', match: ['renishaw'] },
  { name: 'PCB Piezotronics', match: ['pcb'] },
  { name: 'The Modal Shop', match: ['modal shop', 'modalshop'] },
  { name: 'HBK (Hottinger Brüel & Kjær)', match: ['hbk', 'brüel', 'bruel', 'hottinger'] },
  { name: 'Kistler', match: ['kistler'] },
  { name: 'GRAS', match: ['gras'] },
  { name: 'Fluke', match: ['fluke'] },
]

export function brandOf(manufacturer) {
  const m = (manufacturer ?? '').toLowerCase()
  if (!m) return null
  const words = ` ${m.replace(/[^\p{L}\p{N}&]+/gu, ' ')} `
  return BRANDS.find((b) => b.match.some((k) => words.includes(` ${k} `)))?.name ?? 'Overig'
}
