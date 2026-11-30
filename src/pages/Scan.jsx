import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'

// Haalt het korte ID uit de gescande tekst (werkt ook als er ooit een link in staat)
function toCode(text) {
  const t = text.trim()
  return t.includes('/') ? t.split('/').filter(Boolean).pop() : t
}

export default function Scan() {
  const navigate = useNavigate()
  const scannerRef = useRef(null)
  const [error, setError] = useState(null)
  const [manual, setManual] = useState('')

  useEffect(() => {
    let stopped = false
    const scanner = new Html5Qrcode('reader', {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE, Html5QrcodeSupportedFormats.DATA_MATRIX],
      verbose: false,
    })
    scannerRef.current = scanner
    const starting = scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => { const s = Math.floor(Math.min(w, h) * 0.7); return { width: s, height: s } } },
        (text) => {
          if (stopped) return
          stopped = true
          if (navigator.vibrate) navigator.vibrate(60)
          scanner.stop().finally(() => navigate(`/m/${encodeURIComponent(toCode(text))}`))
        },
        () => {},
      )
      .catch(() => setError('De camera kan niet worden geopend. Geef de browser toestemming voor de camera, of typ de code hieronder in.'))
    return () => {
      stopped = true
      starting.finally(() => { if (scanner.isScanning) scanner.stop().catch(() => {}) })
    }
  }, [navigate])

  function submitManual(e) {
    e.preventDefault()
    if (manual.trim()) navigate(`/m/${encodeURIComponent(toCode(manual))}`)
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold">Scannen</h1>
      <p className="text-slate">Richt de camera op de sticker van het meetmiddel.</p>

      <div className="mt-4 overflow-hidden rounded-lg bg-graphite">
        <div id="reader" className="aspect-square w-full [&_video]:!h-full [&_video]:!w-full [&_video]:object-cover" />
      </div>
      {error && <p className="mt-3 rounded-md bg-warn/15 p-3 text-sm text-graphite">{error}</p>}

      <form onSubmit={submitManual} className="mt-5 flex gap-2">
        <input className="field condensed flex-1 text-lg font-bold uppercase" placeholder="Code, bijv. M0001"
          value={manual} onChange={(e) => setManual(e.target.value)} aria-label="Code handmatig invoeren" />
        <button className="btn-ghost">Zoeken</button>
      </form>
    </div>
  )
}
