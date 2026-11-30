# Bouwt de statische website van OKgauge: één sjabloon, losse pagina's.
# Gebruik: python3 build.py  (schrijft de .html-bestanden in deze map)
import re
from pathlib import Path

HERE = Path(__file__).parent
APP = 'https://kalibratietool.netlify.app'
LOGO = (HERE / 'assets' / 'logo-op-donker.svg').read_text()
LOGO = re.sub(r'\s(width|height)="[^"]*"', '', LOGO, count=2).replace('<svg ', '<svg class="logo" role="img" aria-label="OKgauge" ', 1)

NAV = [('hoe-het-werkt.html', 'Hoe het werkt'), ('functies.html', 'Functies'), ('labels.html', 'Labels'),
       ('prijzen.html', 'Prijzen'), ('over-ons.html', 'Over ons'), ('veelgestelde-vragen.html', 'Vragen')]


def page(file, title, description, body):
    links = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == file else ""}>{t}</a>' for h, t in NAV)
    html = f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="{description}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..800&display=swap">
<link rel="stylesheet" href="site.css">
</head>
<body>
<a class="skip" href="#inhoud">Naar de inhoud</a>
<nav class="nav" aria-label="Hoofdmenu">
  <div class="wrap">
    <a class="brand" href="index.html">{LOGO}</a>
    <button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="navLinks">Menu</button>
    <div class="nav-links" id="navLinks">{links}</div>
    <div class="actions">
      <a class="btn btn-line" href="{APP}" target="_blank" rel="noopener">Inloggen</a>
      <a class="btn btn-primary" href="{APP}" target="_blank" rel="noopener">Gratis starten</a>
    </div>
  </div>
</nav>
<main id="inhoud">
{body}
</main>
<footer>
  <div class="wrap footer-grid">
    <div>{LOGO}<p>Kalibratiebeheer met één scan. Werktitel.</p></div>
    <div><b>Product</b><a href="hoe-het-werkt.html">Hoe het werkt</a><a href="functies.html">Functies</a><a href="labels.html">Labels en printers</a><a href="prijzen.html">Prijzen</a></div>
    <div><b>Over</b><a href="over-ons.html">Over ons</a><a href="veelgestelde-vragen.html">Veelgestelde vragen</a><a href="contact.html">Contact</a></div>
    <div><b>App</b><a href="{APP}" target="_blank" rel="noopener">Inloggen</a><a href="{APP}" target="_blank" rel="noopener">Gratis account aanmaken</a></div>
  </div>
  <div class="wrap legal">© 2026 OKgauge</div>
</footer>
<script src="site.js"></script>
</body>
</html>
'''
    (HERE / file).write_text(html)


def head(kicker, h1, lead):
    return f'''<header class="page-head"><div class="wrap"><span class="kicker">{kicker}</span><h1>{h1}</h1><p class="lead">{lead}</p></div></header>'''


def shot(src, alt, cls='shot'):
    return f'<figure class="{cls}"><img src="img/{src}" alt="{alt}" loading="lazy"></figure>'


CTA = f'''<section class="cta-band"><div class="wrap">
<div><h2>Zelf proberen?</h2><p class="lead">Gratis tot 25 meetmiddelen. Binnen een uur ingericht.</p></div>
<div class="row"><a class="btn btn-signal" href="{APP}" target="_blank" rel="noopener">Gratis starten</a><a class="btn btn-line" href="contact.html">Demo aanvragen</a></div>
</div></section>'''

PHONE = '''<div class="phone-wrap">
  <div class="device" aria-live="polite">
    <span class="btn-side power" aria-hidden="true"></span><span class="btn-side vol1" aria-hidden="true"></span><span class="btn-side vol2" aria-hidden="true"></span>
    <div class="device-screen">
      <div class="sysbar" aria-hidden="true"><span>9:41</span><span class="island"></span><span class="sys-icons">▮▮▮ ◔</span></div>
      <img id="demoShot" src="img/phone-scan-groen.jpg" alt="Scan van D13, portaal-CMM: mag gebruikt worden" width="600" height="1298">
      <span class="glare" aria-hidden="true"></span>
    </div>
  </div>
  <div class="demo-pick" role="group" aria-label="Kies een voorbeeldscan">
    <button type="button" data-shot="phone-scan-groen.jpg" data-alt="Scan van D13, portaal-CMM: mag gebruikt worden" aria-pressed="true">Groen</button>
    <button type="button" data-shot="phone-scan-oranje.jpg" data-alt="Scan van D03, schuifmaat: verloopt binnenkort" aria-pressed="false">Oranje</button>
    <button type="button" data-shot="phone-scan-rood.jpg" data-alt="Scan van D04, schuifmaat: niet gebruiken" aria-pressed="false">Rood</button>
  </div>
  <p class="demo-caption">Echte schermen uit de app. Klik om een andere scan te zien.</p>
</div>'''

PLANS = f'''<div class="plans">
  <div class="plan"><h3>Gratis</h3><div class="price tabular">€ 0 <small>per maand</small></div><div class="limit">Tot 25 meetmiddelen · 1 gebruiker</div>
    <ul><li>Alle functies</li><li>Labels printen</li><li>Auditrapport</li></ul><a class="btn btn-line-dark" href="{APP}" target="_blank" rel="noopener">Gratis starten</a></div>
  <div class="plan featured"><h3>Basis</h3><div class="price tabular">€ 49 <small>per maand</small></div><div class="limit">Tot 250 meetmiddelen · 5 gebruikers</div>
    <ul><li>Alle functies</li><li>Collega's als medewerker of beheerder</li><li>Support per e-mail</li></ul><a class="btn btn-primary" href="{APP}" target="_blank" rel="noopener">Start met Basis</a></div>
  <div class="plan"><h3>Pro</h3><div class="price tabular">€ 99 <small>per maand</small></div><div class="limit">Onbeperkt meetmiddelen en gebruikers</div>
    <ul><li>Alle functies</li><li>Onbeperkt collega's</li><li>Support per e-mail en telefoon</li></ul><a class="btn btn-line-dark" href="{APP}" target="_blank" rel="noopener">Start met Pro</a></div>
</div>'''

STARTER = '''<div class="starter">
  <div class="starter-text">
    <span class="kicker">Startpakket labels</span>
    <h2>Alles om direct te beginnen</h2>
    <p class="lead">Een labelprinter en gelamineerde tape die bestand is tegen de werkplaats. Getest met OKgauge: aansluiten, labels kiezen in de app en printen.</p>
    <ul class="list">
      <li>Brother P-touch CUBE Plus PT-P710BT labelprinter, oplaadbaar, met USB-kabel</li>
      <li>2 rollen Brother TZe-231, 12 mm zwart op wit, voor schuifmaten en micrometers</li>
      <li>1 rol Brother TZe-251, 24 mm zwart op wit, voor CMM's, meetarmen en kasten</li>
      <li>Hulp bij het instellen van de printer</li>
    </ul>
  </div>
  <div class="starter-buy">
    <div class="price tabular">€ 149</div>
    <p class="muted">eenmalig, exclusief btw</p>
    <a class="btn btn-primary" href="contact.html?onderwerp=startpakket">Startpakket bestellen</a>
    <p class="muted small-note">Losse rollen tape bestel je ook bij ons.</p>
  </div>
</div>'''

# ---------------- Home ----------------
page('index.html', 'OKgauge – kalibratiebeheer met één scan',
     'OKgauge beheert de kalibratie van je meetmiddelen. Scan de sticker en zie direct of je ermee mag meten.', f'''
<header class="hero"><div class="wrap hero-grid">
  <div>
    <h1>Scan het meetmiddel. Zie direct of je ermee <span class="mark">mag meten.</span></h1>
    <p class="lead">OKgauge beheert de kalibratie van je meetmiddelen. Elk instrument krijgt een QR-sticker. Wie scant, ziet meteen of het in orde is. En de audit staat met één klik klaar.</p>
    <div class="row"><a class="btn btn-primary" href="{APP}" target="_blank" rel="noopener">Gratis starten</a><a class="btn btn-line" href="hoe-het-werkt.html">Bekijk hoe het werkt</a></div>
    <p class="note">Gratis tot 25 meetmiddelen. Geen creditcard nodig.</p>
  </div>
  {PHONE}
</div></header>

<section class="block"><div class="wrap">
  <div class="head narrow"><span class="kicker">In drie stappen</span><h2>Van Excel-lijst naar een werkvloer die zelf ziet wat mag</h2></div>
  <ol class="trio">
    <li><h3>Sticker</h3><p>Importeer je bestaande lijst en print voor elk meetmiddel een label met een QR-code. Printer en labels bestel je bij ons in één startpakket.</p></li>
    <li><h3>Scan</h3><p>Op de werkvloer scant iedereen met zijn telefoon. Groen, oranje of rood, in twee tellen.</p></li>
    <li><h3>Audit</h3><p>Kalibraties en certificaten staan per meetmiddel vast. Het auditoverzicht maak je met één klik.</p></li>
  </ol>
  <p><a class="more" href="hoe-het-werkt.html">Alle stappen met schermafbeeldingen</a></p>
</div></section>

<section class="block alt"><div class="wrap">
  <div class="head narrow"><span class="kicker">Waarom OKgauge</span><h2>Kalibratie bijhouden in Excel kost tijd en geeft risico</h2><p class="lead">Voorbeeldcijfers voor een bedrijf met 150 meetmiddelen.</p></div>
  <div class="problems">
    <div><span class="num condensed tabular">6 uur</span><h3>per maand aan administratie</h3><p>Lijsten bijwerken, certificaten zoeken en navragen wie welk meetmiddel heeft.</p></div>
    <div><span class="num condensed tabular">2 dagen</span><h3>zoeken voor elke audit</h3><p>Voor ISO 9001 moet je aantonen dat elk meetmiddel gekalibreerd was. Met losse bestanden is dat puzzelen.</p></div>
    <div><span class="num condensed tabular">€ 2.000+</span><h3>bij één afgekeurde partij</h3><p>Meten met een verlopen meetmiddel kan een hele partij kosten: al snel € 2.000 tot € 10.000.</p></div>
  </div>
  <p><a class="more" href="prijzen.html#rekenhulp">Reken uit wat je bespaart</a></p>
</div></section>

<section class="block"><div class="wrap split">
  <div class="head" style="margin:0"><span class="kicker">Overzicht</span><h2>Eén scherm dat laat zien wat aandacht nodig heeft</h2>
    <p class="lead">Het dashboard telt wat in orde is, wat binnenkort verloopt, wat niet gebruikt mag worden en wat bij het lab is. Met de lijsten eronder weet je meteen wat je deze week moet doen.</p>
    <p><a class="more" href="functies.html">Alle functies</a></p></div>
  {shot('dashboard.jpg', 'Dashboard van OKgauge met tellers voor groen, oranje, rood en bij lab')}
</div></section>

<section class="block alt"><div class="wrap">
  <div class="head narrow"><span class="kicker">Prijzen</span><h2>Gratis beginnen, opschalen tot € 99 per maand</h2><p class="lead">Alle functies in elk abonnement. Maandelijks opzegbaar.</p></div>
  {PLANS}
  <p class="addon">Labels nodig? Het <a href="labels.html#startpakket">startpakket met printer en tape</a> kost eenmalig € 149.</p>
  <p><a class="more" href="prijzen.html">Pakketten vergelijken</a></p>
</div></section>

<section class="block"><div class="wrap split">
  <div class="head" style="margin:0"><span class="kicker">Over ons</span><h2>Gebouwd vanuit 25 jaar meettechniek</h2>
    <p class="lead">OKgauge is opgezet door Jan de Bildt, met ervaring bij FARO, Mitutoyo, Argon Measuring Solutions en PCB Piezotronics.</p>
    <p><a class="more" href="over-ons.html">Lees meer over ons</a></p></div>
  <div class="facts">
    <div><b class="condensed">25+</b><span>jaar in technische verkoop</span></div>
    <div><b class="condensed">4</b><span>fabrikanten van meetmiddelen en sensoren</span></div>
    <div><b class="condensed">0</b><span>banden met kalibratielabs: je kiest zelf</span></div>
  </div>
</div></section>
{CTA}''')

# ---------------- Hoe het werkt ----------------
STEPS = [
    ('Importeer je bestaande lijst', 'Upload je Excel-bestand. OKgauge herkent zelf de kolommen, zoals naam, serienummer, fabrikant, meetbereik en laatste kalibratie. Je controleert de koppeling en ziet een voorbeeld van de eerste rijen. Elk meetmiddel krijgt automatisch een korte code, of je gebruikt je eigen codes.',
     shot('importeren.jpg', 'Excel importeren met automatisch gekoppelde kolommen'), ['Kolommen worden automatisch herkend', 'Locaties worden automatisch aangemaakt', "Foto's en certificaten koppel je daarna in bulk"]),
    ('Print de labels en plak ze op', 'Selecteer de meetmiddelen en kies QR-code of de kleinere Data Matrix-code, in een formaat dat past op tape van 12, 18 of 24 mm. Print op een labelprinter met gelamineerde tape. Die bestel je bij ons in het startpakket, of je print om te beginnen op een A4-vel met stickers.',
     shot('labels.jpg', 'Labels printen voor geselecteerde meetmiddelen'), ['QR-code of Data Matrix', 'De code bevat alleen het korte ID, daardoor goed scanbaar', 'Printer en tape bestel je bij ons in het <a href="labels.html#startpakket">startpakket van € 149</a>']),
    ('Scan op de werkvloer', 'Iedereen scant met de camera van zijn telefoon. Het scherm toont meteen of het meetmiddel gebruikt mag worden, met de reden erbij. Vanaf hetzelfde scherm leen je een meetmiddel uit, breng je het terug of keur je het af.',
     '<div class="phones">' + shot('scan-groen.jpg', 'Scan: mag gebruikt worden', 'shot phone-shot') + shot('scan-oranje.jpg', 'Scan: verloopt binnenkort', 'shot phone-shot') + shot('scan-rood.jpg', 'Scan: niet gebruiken', 'shot phone-shot') + '</div>',
     ['Groen: mag gebruikt worden', 'Oranje: verloopt binnenkort, mag nog gebruikt worden', 'Rood: verlopen of afgekeurd, niet gebruiken']),
    ('Houd overzicht op het dashboard', 'Het dashboard laat zien hoeveel meetmiddelen in orde zijn, binnenkort verlopen, niet gebruikt mogen worden of bij het lab zijn. Daaronder de lijsten met wat aandacht nodig heeft.',
     shot('dashboard.jpg', 'Dashboard met tellers en lijsten'), ['Werkt op computer en telefoon', 'Medewerkers zien alleen wat ze nodig hebben']),
    ('Plan en registreer kalibraties', 'De planning laat zien wat te laat is en wat binnen 30 of 90 dagen verloopt, en per lab wat er weg is. Komt een meetmiddel terug, dan registreer je de kalibratie en upload je het certificaat. De volgende datum wordt automatisch berekend. Na goedkeuring wordt de registratie vergrendeld.',
     shot('kalibraties.jpg', 'Planning van kalibraties per periode en per lab') + shot('kalibratie-registreren.jpg', 'Kalibratie registreren met certificaat'),
     ['Extern lab of interne controle', 'Buiten tolerantie zet het meetmiddel automatisch op rood', 'Vergrendelde certificaten kunnen niet meer worden gewijzigd']),
    ('Audit klaar met één klik', 'Het auditoverzicht toont alle meetmiddelen met status, laatste en volgende kalibratie, lab en certificaatnummer. Het afwijkingenrapport laat zien welke kalibraties buiten tolerantie waren. Afdrukken als PDF of exporteren naar Excel.',
     shot('rapport.jpg', 'Auditoverzicht van alle meetmiddelen'), ['Geschikt voor ISO 9001 en IATF 16949', 'Historie per meetmiddel: wie deed wat en wanneer']),
]
steps_html = ''
for n, (t, txt, media, pts) in enumerate(STEPS, 1):
    li = ''.join(f'<li>{p}</li>' for p in pts)
    steps_html += f'''<section class="step"><div class="wrap step-grid">
  <div class="step-text"><span class="step-no condensed">{n}</span><h2>{t}</h2><p class="lead">{txt}</p><ul class="list">{li}</ul></div>
  <div class="step-media">{media}</div>
</div></section>'''
page('hoe-het-werkt.html', 'Hoe het werkt – OKgauge', 'In zes stappen van Excel-lijst naar een audit met één klik, met schermafbeeldingen uit de demo.',
     head('Hoe het werkt', 'In zes stappen van Excel naar een audit met één klik',
          'Alle schermafbeeldingen komen uit de demo-omgeving met 21 voorbeeldmeetmiddelen, van schuifmaten tot een portaal-CMM en PCB-sensoren.') + steps_html + CTA)

# ---------------- Functies ----------------
FEAT = [
    ('Dashboard', True, ['Tellers voor groen, oranje, rood en bij lab', 'Lijst van wat te laat is', 'Lijst van wat binnenkort verloopt']),
    ('Scannen', True, ['QR-code en Data Matrix', 'Statusscherm met reden en datums', 'Code intypen als scannen niet lukt']),
    ('Meetmiddelen', True, ['Foto, merk, serienummer, meetbereik, tolerantie', 'Filteren op status, categorie en merk', 'Excel-import, foto\'s en certificaten in bulk']),
    ('Uitlenen en afkeuren', True, ['Uitlenen en terugbrengen met één tik', 'Afkeuren met reden', 'Alles komt in de historie']),
    ('Kalibraties', True, ['Planning: te laat, 30 en 90 dagen', 'Overzicht per lab van wat er weg is', 'Externe kalibratie en interne controle']),
    ('Certificaten', True, ['PDF of foto uploaden', 'Volgende datum automatisch berekend', 'Vergrendelen na goedkeuring']),
    ('Rapporten', True, ['Auditoverzicht', 'Afwijkingenrapport', 'Export naar PDF en Excel']),
    ('Gebruikers', True, ['Beheerder of medewerker', "Collega's uitnodigen per e-mail", 'Elk bedrijf ziet alleen zijn eigen gegevens']),
    ('Labs', True, ['Keuzelijst met fabrikanten en onafhankelijke labs', 'Of zelf een lab toevoegen', 'Je kiest per meetmiddel']),
    ('Herinneringen per e-mail', False, ['Dagelijkse melding als iets verloopt', 'Weekoverzicht van wat naar het lab moet']),
    ('Certificaat automatisch uitlezen', False, ['Datum, resultaat en serienummer uit de PDF', 'Alleen nog controleren en bevestigen']),
    ('Meer talen en sets', False, ['Engels en Duits', 'Sets van meetmiddelen in één keer naar het lab']),
]
fh = ''.join(f'<div><h3>{t} <span class="tag {"now" if now else "soon"}">{"Nu" if now else "Binnenkort"}</span></h3><ul>' + ''.join(f'<li>{x}</li>' for x in pts) + '</ul></div>' for t, now, pts in FEAT)
page('functies.html', 'Functies – OKgauge', 'Alle functies van OKgauge: scannen, meetmiddelen, kalibraties, certificaten, rapporten en gebruikers.',
     head('Functies', 'Alles wat je nodig hebt, niets wat je in de weg zit', 'Wat er nu in zit en wat er binnenkort bij komt. Alle functies zitten in elk abonnement.') + f'''
<section class="block"><div class="wrap"><div class="features">{fh}</div></div></section>
<section class="block alt"><div class="wrap split">
  <div class="head" style="margin:0"><span class="kicker">Meetmiddelen</span><h2>Je hele meetmiddelenpark in één lijst</h2><p class="lead">Met foto, merk en status. Zoek op code, naam, serienummer of locatie, en filter op status, categorie of merk. Selecteer meetmiddelen om er in één keer labels voor te printen.</p></div>
  {shot('meetmiddelen.jpg', 'Lijst van meetmiddelen met foto, merk en status')}
</div></section>
<section class="block"><div class="wrap split">
  <div class="head" style="margin:0"><span class="kicker">Instellingen</span><h2>Labs, locaties en collega's op één plek</h2><p class="lead">Kies je kalibratielabs uit een lijst met fabrikanten en onafhankelijke labs, of voeg je eigen lab toe. Nodig collega's uit als beheerder of medewerker.</p></div>
  {shot('instellingen.jpg', 'Instellingen met kalibratielabs en locaties')}
</div></section>
<section class="block alt"><div class="wrap narrow">
  <div class="head"><span class="kicker">Meetmiddelen die erin passen</span><h2>Van schuifmaat tot accelerometer</h2></div>
  <div class="cats">
    <div><h3>Handmeetmiddelen</h3><p>Schuifmaten, micrometers, meetklokken, hoogtemeters</p></div>
    <div><h3>Vaste maatvoering</h3><p>Eindmaten, kalibers, ringkalibers, draadkalibers</p></div>
    <div><h3>3D-metrologie</h3><p>Meetarmen, CMM's, laserscanners, lasertrackers</p></div>
    <div><h3>Koppel</h3><p>Momentsleutels, koppelschroevendraaiers</p></div>
    <div><h3>Sensoren</h3><p>Accelerometers, drukopnemers, microfoons, impacthamers, krachtopnemers</p></div>
    <div><h3>Overig</h3><p>Ruwheidsmeters, hardheidsmeters, waterpassen</p></div>
  </div>
</div></section>''' + CTA)

# ---------------- Labels ----------------
page('labels.html', 'Labels en printers – OKgauge', 'Welke labels, codes en printers je nodig hebt om meetmiddelen te markeren met OKgauge.',
     head('Labels en printers', 'Een sticker die tegen de werkplaats kan', 'Je print de labels zelf, direct vanuit OKgauge. Printer en tape bestel je bij ons in één startpakket.') + f'''
<section class="block"><div class="wrap split">
  <div>
    <div class="head"><h2>De code</h2><p class="lead">De code op het label bevat alleen het korte ID van het meetmiddel, bijvoorbeeld D01. Daardoor blijft hij grof genoeg om ook op 12 mm goed te scannen. Alle andere gegevens staan veilig in OKgauge.</p></div>
    <div class="label-demo">
      <div class="label"><img src="img/qr-d01.png" alt="QR-code met de code D01" width="56" height="56"><div><b>D01</b><small>Schuifmaat 150 mm</small></div></div>
    </div>
  </div>
  <div><table class="spec">
    <tr><th>Soort code</th><td>QR-code, of Data Matrix voor kleine oppervlakken</td></tr>
    <tr><th>Formaten</th><td>Klein (12 mm) voor schuifmaten en micrometers, middel (20 mm), groot (30 mm) voor CMM's en meetarmen</td></tr>
    <tr><th>Materiaal</th><td>Gelamineerde tape of polyester labels, zwart op wit</td></tr>
    <tr><th>Zware omstandigheden</th><td>Aluminium plaatjes met gelaserde code, via een graveerbedrijf</td></tr>
  </table></div>
</div></section>
<section class="block alt"><div class="wrap split">
  <div class="head" style="margin:0"><h2>Printen vanuit OKgauge</h2><p class="lead">Selecteer in de lijst de meetmiddelen waarvoor je labels wilt, kies code en formaat, en print.</p></div>
  {shot('labels.jpg', 'Labels printen in OKgauge')}
</div></section>
<section class="block" id="startpakket"><div class="wrap">{STARTER}</div></section>
<section class="block alt"><div class="wrap">
  <div class="head narrow"><h2>Tape bijbestellen</h2><p class="lead">Losse rollen gelamineerde tape bestel je bij ons. Een rol is 8 meter lang.</p></div>
  <div class="table-wrap"><table class="spec wide">
    <tr><th>Tape</th><th>Breedte</th><th>Geschikt voor</th></tr>
    <tr><td><b>Brother TZe-231</b></td><td>12 mm, zwart op wit</td><td>Schuifmaten, micrometers, meetklokken</td></tr>
    <tr><td><b>Brother TZe-241</b></td><td>18 mm, zwart op wit</td><td>Hoogtemeters, momentsleutels, sensoren</td></tr>
    <tr><td><b>Brother TZe-251</b></td><td>24 mm, zwart op wit</td><td>CMM's, meetarmen, opbergkasten</td></tr>
  </table></div>
  <p><a class="btn btn-line-dark" href="contact.html?onderwerp=tape" style="margin-top:1.25rem">Tape bestellen</a></p>
  <p class="small">Heb je al een labelprinter die vanaf de pc print? Dan werkt die ook met OKgauge.</p>
</div></section>
<section class="block"><div class="wrap narrow">
  <div class="head"><h2>Tips voor het plakken</h2></div>
  <ul class="list">
    <li>Maak het oppervlak vet- en stofvrij met alcohol voordat je plakt.</li>
    <li>Plak het label op een plek die niet in de hand ligt en niet over de meetvlakken gaat.</li>
    <li>Past er geen label op het meetmiddel, plak het dan op het opbergdoosje of gebruik een hanglabel.</li>
    <li>Test een paar labels eerst een maand in de werkplaats, zeker waar olie of koelvloeistof is.</li>
  </ul>
</div></section>''' + CTA)

# ---------------- Prijzen ----------------
ROWS = [
    ('Meetmiddelen', '25', '250', 'Onbeperkt'), ('Gebruikers', '1', '5', 'Onbeperkt'),
    ('Scannen met QR en Data Matrix', '✓', '✓', '✓'), ('Labels printen', '✓', '✓', '✓'), ('Excel-import', '✓', '✓', '✓'),
    ("Foto's en certificaten", '✓', '✓', '✓'), ('Kalibratieplanning en labs', '✓', '✓', '✓'), ('Auditoverzicht en afwijkingenrapport', '✓', '✓', '✓'),
    ('Export naar PDF en Excel', '✓', '✓', '✓'), ('Medewerkers en beheerders', '–', '✓', '✓'),
    ('Herinneringen per e-mail (binnenkort)', '✓', '✓', '✓'), ('Support', 'Help-artikelen', 'E-mail', 'E-mail en telefoon'),
    ('Prijs per maand', '€ 0', '€ 49', '€ 99'),
]
rows = ''.join(f'<tr><th scope="row">{a}</th><td>{b}</td><td>{c}</td><td>{d}</td></tr>' for a, b, c, d in ROWS)
page('prijzen.html', 'Prijzen – OKgauge', 'Gratis tot 25 meetmiddelen. Basis € 49 en Pro € 99 per maand. Alle functies in elk abonnement, maandelijks opzegbaar.',
     head('Prijzen', 'Eenvoudige prijzen, maandelijks opzegbaar', 'Alle functies in elk abonnement. Je betaalt alleen voor het aantal meetmiddelen en gebruikers. Prijzen zijn exclusief btw.') + f'''
<section class="block"><div class="wrap">{PLANS}</div></section>
<section class="block alt" id="startpakket"><div class="wrap">{STARTER}</div></section>
<section class="block alt"><div class="wrap">
  <div class="head narrow"><h2>Pakketten vergelijken</h2></div>
  <div class="table-wrap"><table class="compare">
    <thead><tr><th></th><th>Gratis</th><th class="hl">Basis</th><th>Pro</th></tr></thead>
    <tbody>{rows}</tbody>
  </table></div>
</div></section>
<section class="block" id="rekenhulp"><div class="wrap split">
  <div class="head" style="margin:0"><span class="kicker">Rekenhulp</span><h2>Reken zelf uit wat je bespaart</h2><p class="lead">Vul je eigen cijfers in. De voorbeeldwaarden horen bij een bedrijf met 150 meetmiddelen. Vermeden afkeur van een partij is niet meegerekend.</p></div>
  <form class="calc" id="calc" aria-label="Rekenhulp besparing">
    <div class="calc-row">
      <label for="cHours">Uren administratie per maand<input id="cHours" type="number" min="0" step="1" value="6"></label>
      <label for="cRate">Uurtarief (€)<input id="cRate" type="number" min="0" step="5" value="60"></label>
      <label for="cAudit">Dagen auditvoorbereiding per jaar<input id="cAudit" type="number" min="0" step="1" value="2"></label>
    </div>
    <div class="result tabular" aria-live="polite">
      <span>Minder administratie</span><b id="rAdmin">€ 4.320</b>
      <span>Snellere audit</span><b id="rAudit">€ 960</b>
      <span class="total">Besparing per jaar</span><b class="total" id="rTotal">€ 5.280</b>
      <span>OKgauge Basis per jaar</span><b>€ 588</b>
      <span class="x condensed" id="rX">9× terugverdiend</span>
    </div>
  </form>
</div></section>
<section class="block alt"><div class="wrap narrow faq">
  <div class="head"><h2>Vragen over betalen</h2></div>
  <details><summary>Kan ik maandelijks opzeggen?</summary><p>Ja. Alle abonnementen zijn maandelijks opzegbaar. Je gegevens kun je altijd exporteren naar Excel.</p></details>
  <details><summary>Wat gebeurt er als ik meer meetmiddelen heb dan mijn pakket?</summary><p>Dan stap je over naar een groter pakket. Dat kan op elk moment, je betaalt vanaf dan het nieuwe bedrag.</p></details>
  <details><summary>Zijn de prijzen inclusief btw?</summary><p>Nee, alle prijzen zijn exclusief btw.</p></details>
  <details><summary>Heb ik een creditcard nodig voor het gratis pakket?</summary><p>Nee. Je maakt een account aan met je e-mailadres en begint direct.</p></details>
</div></section>''' + CTA)

# ---------------- Over ons ----------------
page('over-ons.html', 'Over ons – OKgauge', 'OKgauge is opgezet door Jan de Bildt, met meer dan 25 jaar ervaring in technische verkoop in de meettechniek.',
     head('Over ons', 'Gebouwd vanuit 25 jaar meettechniek', 'OKgauge is opgezet door Jan de Bildt. Hij werkt al meer dan 25 jaar in technische verkoop, bij fabrikanten van meetmiddelen en sensoren.') + '''
<section class="block"><div class="wrap split">
  <div>
    <div class="head"><h2>Jan de Bildt</h2>
    <p class="lead">Jan werkte als Regional Manager bij FARO, als Commercial Manager bij Mitutoyo, als Sales &amp; Marketing Manager bij Argon Measuring Solutions en als Field Sales Engineer bij PCB Piezotronics. Daarmee kent hij de meettechniek van twee kanten: de meetmiddelen en sensoren zelf, en de bedrijven die er dagelijks mee werken.</p>
    <p class="lead">OKgauge brengt die ervaring samen in software die het beheer van meetmiddelen eenvoudig maakt, voor de werkvloer en voor de auditor.</p></div>
  </div>
  <div>
    <h3>Ervaring</h3>
    <ul class="roles">
      <li><b>Regional Manager</b><span>FARO</span></li>
      <li><b>Commercial Manager</b><span>Mitutoyo</span></li>
      <li><b>Sales &amp; Marketing Manager</b><span>Argon Measuring Solutions</span></li>
      <li><b>Field Sales Engineer</b><span>PCB Piezotronics</span></li>
    </ul>
  </div>
</div></section>
<section class="block alt"><div class="wrap">
  <div class="head narrow"><span class="kicker">Waar we voor staan</span><h2>Drie uitgangspunten</h2></div>
  <div class="problems principles">
    <div><h3>Eenvoud op de werkvloer</h3><p>Wie meet, wil één ding weten: mag ik dit gebruiken? Daar is de app op gebouwd. Alles wat de werkvloer niet nodig heeft, zit niet in de weg.</p></div>
    <div><h3>Onafhankelijk</h3><p>OKgauge is niet gebonden aan een kalibratielab of fabrikant. Je kiest per meetmiddel zelf waar het naartoe gaat.</p></div>
    <div><h3>Jouw gegevens blijven van jou</h3><p>Elk bedrijf ziet alleen zijn eigen gegevens. De database staat in de Europese Unie, en je exporteert je overzicht altijd naar Excel.</p></div>
  </div>
</div></section>''' + CTA)

# ---------------- Vragen ----------------
FAQ = {
    'Algemeen': [
        ('Wat is OKgauge?', 'Software voor het beheer van meetmiddelen en kalibraties. Elk meetmiddel krijgt een sticker met een QR-code. Wie scant, ziet direct of het meetmiddel gebruikt mag worden.'),
        ('Helpt OKgauge bij ISO 9001, ISO 17025 en IATF 16949?', 'Ja. Deze normen vragen dat je meetmiddelen beheerst zijn: gekalibreerd, herleidbaar en met een vastgelegde historie. OKgauge legt dat per meetmiddel vast en maakt er een auditoverzicht van. De software vervangt je kwaliteitssysteem niet, maar maakt het bewijs eenvoudig.'),
        ('Moet ik een bepaald kalibratielab gebruiken?', 'Nee. Je kiest per meetmiddel zelf het lab. Kies uit de lijst met fabrikanten en onafhankelijke labs, of voeg je eigen lab toe.'),
        ('Welke meetmiddelen kan ik beheren?', 'Alles met een kalibratietermijn en een serienummer: van schuifmaten en micrometers tot meetarmen, CMM\'s, accelerometers en drukopnemers.'),
    ],
    'Gebruik': [
        ('Werkt het op elke telefoon?', 'Ja. OKgauge werkt in de browser van elke moderne telefoon, tablet en computer. Je kunt het op je beginscherm zetten als een app. Er is niets te installeren.'),
        ('Hoe krijg ik mijn bestaande gegevens erin?', 'Met de Excel-import. De app herkent de kolommen zelf. Foto\'s en certificaten koppel je in bulk door de bestandsnaam met de code van het meetmiddel te laten beginnen.'),
        ('Wat kan een medewerker en wat een beheerder?', 'Een medewerker scant, leent uit en keurt af. Een beheerder kan daarnaast meetmiddelen toevoegen, kalibraties registreren, rapporten maken en collega\'s uitnodigen.'),
        ('Wat heb ik nodig voor de labels?', 'Een labelprinter met gelamineerde tape. Die bestel je bij ons in het <a href="labels.html#startpakket">startpakket van € 149</a>: een Brother P-touch PT-P710BT en drie rollen tape. Om te beginnen kun je ook op een A4-vel met stickers printen.'),
    ],
    'Gegevens en veiligheid': [
        ('Zijn mijn gegevens veilig?', 'Elk bedrijf ziet alleen zijn eigen meetmiddelen, certificaten en foto\'s. De gegevens staan in een database binnen de Europese Unie. Certificaten zijn alleen te openen met een tijdelijke, persoonlijke link.'),
        ('Kan een certificaat achteraf worden gewijzigd?', 'Na goedkeuring wordt een kalibratie vergrendeld. Daarna kan niemand de registratie of het certificaat nog wijzigen of verwijderen.'),
        ('Kan ik mijn gegevens meenemen?', 'Ja. Je exporteert je overzicht altijd naar Excel.'),
    ],
    'Prijzen': [
        ('Wat kost OKgauge?', 'Gratis tot 25 meetmiddelen. Basis kost € 49 en Pro € 99 per maand, exclusief btw. Zie <a href="prijzen.html">prijzen</a>.'),
        ('Kan ik opzeggen?', 'Ja, maandelijks.'),
        ('Wat kost het startpakket voor labels?', 'Eenmalig € 149 exclusief btw, voor een Brother P-touch PT-P710BT, twee rollen 12 mm tape en een rol 24 mm tape. Losse rollen bestel je ook bij ons.'),
    ],
}
fq = ''
for group, items in FAQ.items():
    fq += f'<div class="faq-group"><h2>{group}</h2>' + ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in items) + '</div>'
page('veelgestelde-vragen.html', 'Veelgestelde vragen – OKgauge', 'Antwoorden op vragen over OKgauge: normen, labs, gebruik, gegevens en prijzen.',
     head('Veelgestelde vragen', 'Vragen en antwoorden', 'Staat je vraag er niet bij? <a href="contact.html">Neem contact op</a>.') +
     f'<section class="block"><div class="wrap narrow faq">{fq}</div></section>' + CTA)

# ---------------- Contact ----------------
page('contact.html', 'Contact – OKgauge', 'Vraag een demo aan of stel je vraag over OKgauge.',
     head('Contact', 'Een demo of een vraag?', 'Laat je gegevens achter. We nemen binnen één werkdag contact op.') + '''
<section class="block"><div class="wrap split">
  <form class="cform" id="cform" name="contact" method="POST" data-netlify="true" netlify-honeypot="website">
    <input type="hidden" name="form-name" value="contact">
    <p hidden><label>Niet invullen <input name="website"></label></p>
    <div class="two">
      <label for="fName">Naam<input id="fName" name="naam" required autocomplete="name"></label>
      <label for="fCompany">Bedrijf<input id="fCompany" name="bedrijf" autocomplete="organization"></label>
    </div>
    <div class="two">
      <label for="fEmail">E-mailadres<input id="fEmail" name="email" type="email" required autocomplete="email"></label>
      <label for="fPhone">Telefoon<input id="fPhone" name="telefoon" type="tel" autocomplete="tel"></label>
    </div>
    <div class="two">
      <label for="fCount">Aantal meetmiddelen<input id="fCount" name="aantal" type="number" min="0" inputmode="numeric"></label>
      <label for="fWhat">Waarvoor<select id="fWhat" name="onderwerp"><option value="Demo aanvragen">Demo aanvragen</option><option value="Startpakket bestellen" data-key="startpakket">Startpakket bestellen (€ 149)</option><option value="Tape bestellen" data-key="tape">Tape bijbestellen</option><option>Vraag over de app</option><option>Vraag over prijzen</option><option>Anders</option></select></label>
    </div>
    <label for="fAddress" id="fAddressWrap" hidden>Afleveradres<textarea id="fAddress" name="afleveradres" rows="3"></textarea></label>
    <label for="fMsg">Bericht<textarea id="fMsg" name="bericht" rows="5"></textarea></label>
    <div><button class="btn btn-primary" type="submit">Aanvraag versturen</button></div>
    <p id="fError" class="error" hidden>Vul je naam en een geldig e-mailadres in.</p>
  </form>
  <div class="contact-side">
    <div class="sent" id="fSent" hidden><b>Bedankt voor je aanvraag.</b><p>We nemen binnen één werkdag contact op.</p></div>
    <h2>Rechtstreeks mailen</h2>
    <p class="lead">Liever direct een e-mail? Stuur je vraag naar:</p>
    <div class="mailbox"><code id="mailAddr">info@handenspandiensten.nl</code><button type="button" id="copyMail">Kopiëren</button></div>
    <h3 style="margin-top:2rem">Wat je kunt verwachten</h3>
    <ul class="list"><li>Antwoord binnen één werkdag</li><li>Een demo van 30 minuten via Teams of op locatie</li><li>Hulp bij het importeren van je eerste lijst</li></ul>
  </div>
</div></section>''')

print('klaar')
