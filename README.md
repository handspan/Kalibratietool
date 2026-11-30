# Kalibratietool

Webapp voor het beheer van meetmiddelen en kalibraties. Elk meetmiddel krijgt een QR- of Data Matrix-sticker; scannen laat direct zien of het nog gebruikt mag worden.

## Techniek

- React + Vite + Tailwind CSS
- Supabase: database, inloggen en opslag van certificaten en foto's
- Netlify: hosting (instellingen in `netlify.toml`)

## Lokaal draaien

```bash
npm install
npm run dev
```

De Supabase-gegevens staan in `.env` (de publishable key mag openbaar zijn; de beveiliging zit in de Row Level Security-regels van de database).

## Functies in deze versie

- Account aanmaken, bedrijf instellen, collega's uitnodigen (beheerder of medewerker)
- Dashboard met groen, oranje, rood en bij lab
- Scannen met de camera van de telefoon (QR en Data Matrix) of code intypen
- Statusscherm per meetmiddel met uitlenen, afkeuren, naar lab sturen en historie
- Meetmiddelen toevoegen, bewerken en importeren uit Excel
- Kalibraties en interne controles registreren, certificaat uploaden en vergrendelen
- Planning: te laat, binnen 30 dagen, 31 tot 90 dagen, per lab
- Auditoverzicht en afwijkingenrapport, afdrukken als PDF of exporteren naar Excel
- Labels printen in drie formaten

## Database

Het schema staat als migraties in het Supabase-project *Kalibratietool* (Database → Migrations): `init_schema`, `log_tweaks`, `invites` en `grants_authenticated`.
