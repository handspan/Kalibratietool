import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchInstruments, signedThumbs } from '../lib/data'
import { statusOf, STATUS, formatDate, CATEGORIES, BRANDS, brandOf } from '../lib/status'
import StatusBadge from '../components/StatusBadge'
import Icon from '../components/Icon'
import BrandTag from '../components/BrandTag'

export default function Instruments() {
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [brand, setBrand] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [thumbs, setThumbs] = useState({})

  useEffect(() => {
    fetchInstruments().then((list) => { setItems(list); signedThumbs(list).then(setThumbs) }).catch(() => setItems([]))
  }, [])

  const filtered = useMemo(() => {
    if (!items) return []
    const term = q.trim().toLowerCase()
    return items.filter((i) =>
      (!status || statusOf(i) === status) &&
      (!category || i.category === category) &&
      (!brand || brandOf(i.manufacturer) === brand) &&
      (!term || [i.code, i.name, i.serial_number, i.manufacturer, i.locations?.name]
        .some((v) => v?.toLowerCase().includes(term))))
  }, [items, q, status, category, brand])

  const counts = useMemo(() => (items ?? []).reduce((acc, i) => {
    const b = brandOf(i.manufacturer); if (b) acc[b] = (acc[b] || 0) + 1; return acc
  }, {}), [items])

  function toggle(id) {
    const next = new Set(selected)
    next.has(id) ? next.delete(id) : next.add(id)
    setSelected(next)
  }
  const allSelected = filtered.length > 0 && filtered.every((i) => selected.has(i.id))
  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(filtered.map((i) => i.id)))
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Meetmiddelen</h1>
          <p className="text-slate">{items ? `${items.length} in totaal` : 'Laden…'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/meetmiddelen/importeren" className="btn-ghost px-3 text-sm md:px-4 md:text-[15px]"><Icon name="upload" size={18} /> Importeren</Link>
          <Link to="/meetmiddelen/bestanden" className="btn-ghost px-3 text-sm md:px-4 md:text-[15px]"><Icon name="file" size={18} /> Foto's en certificaten</Link>
          <Link to="/meetmiddelen/nieuw" className="btn-primary px-3 text-sm md:px-4 md:text-[15px]"><Icon name="plus" size={18} /> Toevoegen</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative w-full md:w-auto md:min-w-56 md:flex-1">
          <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate" />
          <input className="field pl-10" placeholder="Zoek op code, naam, serienummer of locatie"
            value={q} onChange={(e) => setQ(e.target.value)} aria-label="Zoeken" />
        </div>
        <select className="field min-w-[calc(50%-4px)] flex-1 md:min-w-0 md:w-auto md:flex-none" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter op status">
          <option value="">Alle statussen</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="field min-w-[calc(50%-4px)] flex-1 md:min-w-0 md:w-auto md:flex-none" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter op categorie">
          <option value="">Alle categorieën</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="field min-w-[calc(50%-4px)] flex-1 md:min-w-0 md:w-auto md:flex-none" value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Filter op merk">
          <option value="">Alle merken</option>
          {BRANDS.map((b) => <option key={b.name} value={b.name}>{b.name}{counts[b.name] ? ` (${counts[b.name]})` : ''}</option>)}
          <option value="Overig">Overige merken</option>
        </select>
      </div>

      {selected.size > 0 && (
        <div className="flex items-center justify-between rounded-md bg-graphite px-4 py-2.5 text-white">
          <span>{selected.size} geselecteerd</span>
          <button className="flex items-center gap-2 font-semibold" onClick={() => navigate(`/labels?ids=${[...selected].join(',')}`)}>
            <Icon name="print" size={18} /> Labels printen
          </button>
        </div>
      )}

      {items && items.length === 0 ? (
        <div className="panel p-6 text-slate">Nog geen meetmiddelen. Importeer je Excel-lijst of voeg er een toe.</div>
      ) : (
        <div className="panel overflow-hidden">
          <table className="w-full text-left text-[15px]">
            <thead className="hidden border-b border-rule bg-steel/50 text-sm text-slate md:table-header-group">
              <tr>
                <th className="w-10 px-4 py-2.5"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Alles selecteren" /></th>
                <th className="w-16 px-2 py-2.5"><span className="sr-only">Foto</span></th>
                <th className="px-2 py-2.5 font-medium">Code</th>
                <th className="px-2 py-2.5 font-medium">Meetmiddel</th>
                <th className="px-2 py-2.5 font-medium">Locatie</th>
                <th className="px-2 py-2.5 font-medium">Volgende kalibratie</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {filtered.map((i) => (
                <tr key={i.id} className="cursor-pointer hover:bg-steel/50" onClick={() => navigate(`/m/${i.code}`)}>
                  <td className="w-10 px-4 py-3 align-top md:align-middle" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(i.id)} onChange={() => toggle(i.id)} aria-label={`Selecteer ${i.code}`} />
                  </td>
                  <td className="w-16 px-2 py-2">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-md border border-rule bg-steel">
                      {thumbs[i.id] ? <img src={thumbs[i.id]} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Icon name="file" size={18} className="text-slate/50" />}
                    </div>
                  </td>
                  <td className="condensed hidden px-2 py-3 font-bold md:table-cell">{i.code}</td>
                  <td className="px-2 py-3">
                    <div className="font-medium">{i.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate">
                      <span className="condensed font-bold text-graphite md:hidden">{i.code}</span>
                      <BrandTag manufacturer={i.manufacturer} />
                      <span>{i.serial_number ? `SN ${i.serial_number}` : i.category}</span>
                    </div>
                    <div className="mt-1.5 md:hidden"><StatusBadge instrument={i} /></div>
                  </td>
                  <td className="hidden px-2 py-3 text-slate md:table-cell">{i.locations?.name || '—'}</td>
                  <td className="tabular hidden px-2 py-3 md:table-cell">{formatDate(i.next_due)}</td>
                  <td className="hidden px-4 py-3 md:table-cell"><StatusBadge instrument={i} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {items && filtered.length === 0 && <p className="px-4 py-6 text-slate">Geen meetmiddelen gevonden met deze filters.</p>}
        </div>
      )}
    </div>
  )
}
