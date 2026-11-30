import { useMemo } from 'react'
import bwipjs from 'bwip-js'

// Tekent een QR- of Data Matrix-code als SVG. De code bevat alleen het korte ID.
export default function Barcode({ value, type = 'qrcode', className = '', style }) {
  const svg = useMemo(() => {
    try {
      return bwipjs.toSVG({
        bcid: type === 'datamatrix' ? 'datamatrix' : 'qrcode',
        text: value,
        scale: 3,
        paddingwidth: 0,
        paddingheight: 0,
        ...(type === 'qrcode' ? { eclevel: 'M' } : {}),
      })
    } catch {
      return ''
    }
  }, [value, type])
  return <div style={style} className={`[&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />
}
