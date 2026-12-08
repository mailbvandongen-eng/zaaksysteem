# Zaaksysteem Ketenvisualisatie - Gemeente Westland

## Changelog bijwerken (VERPLICHT)

Bij **elke wijziging** aan de website moet de changelog worden bijgewerkt in `js/changelog.js`.

### Hoe:
1. Open `js/changelog.js`
2. Voeg bovenaan de `changelog` array een nieuwe entry toe voor de datum van vandaag (of voeg toe aan de bestaande entry als er al een is voor vandaag)
3. Beschrijf in gewoon Nederlands wat er is veranderd

### Voorbeeld:
```js
{
    datum: "2026-02-04",
    wijzigingen: [
        "Schuldhulpverlening (Stratech Perspectief Cloud) toegevoegd aan de roadmap"
    ]
},
```

### Regels:
- Datum formaat: `YYYY-MM-DD`
- De nieuwste datum staat altijd bovenaan
- Beschrijvingen in B1 Nederlands
- De "Stand van zaken" link in de footer toont automatisch de laatste datum
- Bij klikken opent een overlay met de volledige geschiedenis

## Ketenkaart (keten.html)

- Stations, lijnen en ritten: `js/keten-data.js`. Lampjeslogica: `js/keten-status.js`. Tekenen: `js/keten.js`, opmaak `css/keten.css` (licht en donker).
- Lampjes komen uit drie bronnen (voorrang van boven naar onder):
  1. `data/storingen.json` — handmatige melding van beheer
  2. `status-intern.json` op branch `status` — meetpunt binnen de gemeente (zie `docs/meetpunt-ict.md`)
  3. `status.json` op branch `status` — GitHub Action `keten-check.yml`, elk kwartier, openbare stations
- Meting ouder dan 2 uur → grijs. Bron weg → laatst bekende stand uit localStorage.
- Nooit interne adressen of servernamen in deze (openbare) repo zetten; een test bewaakt dat alleen `controle: 'auto'` een url heeft.
- GitHub zet geplande Actions uit na 60 dagen zonder commits op `main`. Grijze lampjes met "te oud" → workflow weer aanzetten in het tabblad Actions.

### Testen
- Logica en gegevens: `node --test tests/`
- Browser (iPhone WebKit + desktop Chromium, licht/donker, ritten, paneel, cache):
  `PW_DIR=<map met node_modules/playwright-core> WEBKIT=<pad naar webkit pw_run.sh> CHROMIUM=/usr/bin/chromium node tests/keten-browser.mjs`
  Schermafbeeldingen in `tests/uit/` (niet in git).
