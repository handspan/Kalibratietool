import { STATUS, statusOf } from '../lib/status'

export default function StatusBadge({ instrument, size = 'sm' }) {
  const s = STATUS[statusOf(instrument)]
  const pad = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ${pad}`}
      style={{ color: `color-mix(in srgb, ${s.color} 78%, black)`, background: `color-mix(in srgb, ${s.color} 12%, white)` }}>
      <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
      {s.label}
    </span>
  )
}
