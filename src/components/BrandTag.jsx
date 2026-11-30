import { brandOf } from '../lib/status'

// Logo's die met toestemming zijn aangeleverd; overige merken tonen de naam
const LOGOS = {
  Mitutoyo: { src: '/brands/mitutoyo.svg', h: 'h-3' },
  FARO: { src: '/brands/faro.png', h: 'h-3' },
  'PCB Piezotronics': { src: '/brands/pcb.png', h: 'h-3.5' },
  ZEISS: { src: '/brands/zeiss.png', h: 'h-5' },
}

export default function BrandTag({ manufacturer }) {
  if (!manufacturer) return null
  const brand = brandOf(manufacturer)
  const logo = LOGOS[brand]
  const label = brand && brand !== 'Overig' ? brand.replace(/ \(.*\)$/, '') : manufacturer
  if (logo) {
    return (
      <span className="inline-flex h-6 items-center rounded border border-rule bg-white px-1.5" title={label}>
        <img src={logo.src} alt={label} className={`${logo.h} w-auto max-w-24 object-contain`} />
      </span>
    )
  }
  return (
    <span className="condensed inline-flex h-6 items-center rounded border border-rule bg-plate px-1.5 text-[12px] font-bold tracking-wide text-graphite">
      {label}
    </span>
  )
}
