import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import Barcode from '../components/Barcode'
import Icon from '../components/Icon'

// Labelformaten in millimeters; de code zelf blijft altijd vierkant
const SIZES = {
  small: { label: 'Klein (12 mm), voor schuifmaten en micrometers', code: 12, w: 34, h: 16 },
  medium: { label: 'Middel (20 mm)', code: 20, w: 50, h: 24 },
  large: { label: 'Groot (30 mm), voor CMM en meetarmen', code: 30, w: 70, h: 36 },
}

export default function Labels() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { company } = useAuth()
  const [items, setItems] = useState([])
  const [type, setType] = useState('qrcode')
  const [size, setSize] = useState('small')

  useEffect(() => {
    const ids = (params.get('ids') ?? '').split(',').filter(Boolean)
    if (ids.length === 0) return
    supabase.from('instruments').select('id, code, name').in('id', ids).order('code').then(({ data }) => setItems(data ?? []))
  }, [params])

  const s = SIZES[size]

  return (
    <div className="space-y-5">
      <div className="no-print space-y-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate hover:text-graphite">
          <Icon name="back" size={16} /> Terug
        </button>
        <h1 className="text-2xl font-bold">Labels printen</h1>
        <p className="max-w-prose text-slate">
          Print op een labelprinter of op een A4-vel met stickers. Gebruik voor de werkplaats gelamineerde polyester labels; die zijn bestand tegen olie en koelvloeistof.
        </p>
        <div className="flex flex-wrap gap-3">
          <select className="field w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Soort code">
            <option value="qrcode">QR-code</option>
            <option value="datamatrix">Data Matrix (kleiner)</option>
          </select>
          <select className="field w-auto" value={size} onChange={(e) => setSize(e.target.value)} aria-label="Formaat">
            {Object.entries(SIZES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button onClick={() => window.print()} disabled={!items.length} className="btn-primary"><Icon name="print" size={18} /> Printen</button>
        </div>
      </div>

      {items.length === 0 ? <p className="text-slate">Selecteer eerst meetmiddelen in het overzicht.</p> : (
        <div className="flex flex-wrap gap-[2mm] rounded-lg bg-plate p-4 print:bg-white print:p-0">
          {items.map((i) => (
            <div key={i.id} className="flex items-center gap-[1.5mm] overflow-hidden rounded-[1mm] border border-graphite/30 bg-white p-[1.5mm] text-graphite"
              style={{ width: `${s.w}mm`, height: `${s.h}mm`, breakInside: 'avoid' }}>
              <Barcode value={i.code} type={type} className="shrink-0" style={{ width: `${s.code}mm`, height: `${s.code}mm` }} />
              <div className="min-w-0 leading-tight">
                <div className="condensed font-extrabold" style={{ fontSize: `${s.code * 0.55}pt` }}>{i.code}</div>
                {size !== 'small' && <div className="truncate" style={{ fontSize: `${Math.max(5, s.code * 0.25)}pt` }}>{company?.name}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
