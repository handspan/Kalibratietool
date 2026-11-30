// Menu op mobiel
const menuBtn = document.getElementById('menuBtn')
const navLinks = document.getElementById('navLinks')
if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open')
    menuBtn.setAttribute('aria-expanded', open)
  })
}

const $ = (id) => document.getElementById(id)

// Telefoon-demo op de homepage
const demos = [
  { color: 'var(--ok)', big: 'Mag gebruikt worden', why: 'Volgende kalibratie over 268 dagen.', name: 'Portaal-CMM', brand: 'ZEISS CONTURA', code: 'D13', last: '25 aug 2026', next: '25 aug 2027', lab: 'ZEISS' },
  { color: 'var(--warn)', big: 'Mag nog gebruikt worden', why: 'Kalibratie verloopt over 18 dagen.', name: 'Digitale schuifmaat 150 mm', brand: 'Mitutoyo', code: 'D03', last: '18 dec 2025', next: '18 dec 2026', lab: 'Mitutoyo' },
  { color: 'var(--bad)', big: 'Niet gebruiken', why: 'Kalibratie is 59 dagen verlopen.', name: 'Analoge schuifmaat 150 mm', brand: 'Mitutoyo', code: 'D04', last: '2 okt 2025', next: '2 okt 2026', lab: 'Mitutoyo' },
]
document.querySelectorAll('.demo-pick button').forEach((b) => b.addEventListener('click', () => {
  const d = demos[+b.dataset.i]
  $('demoStatus').style.background = d.color
  $('demoFoot').style.background = `color-mix(in srgb, ${d.color} 78%, #000)`
  $('demoBig').textContent = d.big; $('demoWhy').textContent = d.why
  $('demoName').textContent = d.name; $('demoBrand').textContent = d.brand; $('demoCode').textContent = d.code
  $('demoLast').textContent = d.last; $('demoNext').textContent = d.next; $('demoLab').textContent = d.lab
  document.querySelectorAll('.demo-pick button').forEach((x) => x.setAttribute('aria-pressed', x === b))
}))

// Rekenhulp op de prijzenpagina
if ($('calc')) {
  const eur = (n) => '€ ' + Math.round(n).toLocaleString('nl-NL')
  const calc = () => {
    const h = Math.max(0, +$('cHours').value || 0), r = Math.max(0, +$('cRate').value || 0), a = Math.max(0, +$('cAudit').value || 0)
    const admin = h * r * 12, audit = a * 8 * r, total = admin + audit, x = total / 588
    $('rAdmin').textContent = eur(admin); $('rAudit').textContent = eur(audit); $('rTotal').textContent = eur(total)
    $('rX').textContent = x >= 1 ? `${x.toLocaleString('nl-NL', { maximumFractionDigits: 0 })}× terugverdiend` : 'Nog niet terugverdiend'
    $('rX').style.color = x >= 1 ? 'var(--ok)' : 'var(--muted)'
  }
  ;['cHours', 'cRate', 'cAudit'].forEach((id) => $(id).addEventListener('input', calc))
  $('calc').addEventListener('submit', (e) => e.preventDefault())
  calc()
}

// Contactformulier: verstuurd via Netlify Forms; zonder Netlify blijft het formulier staan met het e-mailadres ernaast
if ($('cform')) {
  $('cform').addEventListener('submit', async (e) => {
    e.preventDefault()
    const ok = $('fName').value.trim() && /\S+@\S+\.\S+/.test($('fEmail').value)
    $('fError').hidden = !!ok
    if (!ok) return
    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData($('cform'))).toString(),
      })
      if (!res.ok) throw new Error()
      $('cform').hidden = true
      $('fSent').hidden = false
    } catch {
      $('fError').textContent = 'Versturen lukte niet. Mail je aanvraag naar het adres hiernaast.'
      $('fError').hidden = false
    }
  })
  $('copyMail').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('mailAddr').textContent); $('copyMail').textContent = 'Gekopieerd' }
    catch { const r = document.createRange(); r.selectNodeContents($('mailAddr')); const s = getSelection(); s.removeAllRanges(); s.addRange(r) }
  })
}
