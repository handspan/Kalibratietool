import { brandOf } from '../lib/status'

// Neutraal merklabel met de naam van de fabrikant (geen merklogo)
export default function BrandTag({ manufacturer }) {
  if (!manufacturer) return null
  const brand = brandOf(manufacturer)
  const label = brand && brand !== 'Overig' ? brand.replace(/ \(.*\)$/, '') : manufacturer
  return (
    <span className="condensed inline-flex items-center rounded border border-rule bg-plate px-1.5 py-px text-[12px] font-bold tracking-wide text-graphite">
      {label}
    </span>
  )
}
