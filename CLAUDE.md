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
- Indeling (Bob, 8-12-2026): de vier vragen (aanvullen, vragen, aanvragen, inzien/toevoegen) + Antwoord + BRP-gegevens (DDS voedt Centric BZ, Suite4SD, Rx.E, SIMform). Alleen de huidige stand, geen "wordt gemaakt/gaat weg". Buiten beschouwing: andere mijn-omgevingen, Key2Belastingen, RX.Mission, Stratech, JVS, DiVault, DMS'en.
- Wissel `aangesloten`: ja → Dyanix → Rx.E, notificatie per mail; nee → Kofax → Corsa, brief. BZ: 10 producten aangesloten (`KETEN_AANGESLOTEN_BZ`), balieprocessen niet.
- Lampjes (voorrang van boven naar onder):
  1. `data/storingen.json` — handmatige melding van beheer
  2. ernstigste van: eigen check (Nalopen, Ja/Nee, localStorage `kt-checks`, telt 24 uur) en meting
  3. meting: `status-intern.json` (meetpunt ICT, `docs/meetpunt-ict.md`) of `status.json` (Action `keten-check.yml`, openbare stations) op branch `status`
- Oorzaken A/B per station zijn een eerste versie; Bob kijkt ze na.
- Meting ouder dan 2 uur → grijs. Bron weg → laatst bekende stand uit localStorage.
- Nooit interne adressen of servernamen in deze (openbare) repo zetten; een test bewaakt dat alleen `controle: 'auto'` een url heeft.
- Meting draait op twee plekken: Bobs server (`ketenkaart-meting.timer`, elk kwartier, `tools/keten-push.sh`; eenheden in `/root/server/system/etc/systemd/system/`) en de GitHub Action (vangnet; GitHub start geplande runs onbetrouwbaar). Beide overschrijven één commit op branch `status`.
- GitHub zet geplande Actions uit na 60 dagen zonder commits op `main`. Grijze lampjes met "te oud" → workflow weer aanzetten in het tabblad Actions.

### Testen
- Logica en gegevens: `node --test tests/`
- Browser (iPhone WebKit + desktop Chromium, licht/donker, ritten, paneel, cache):
  `PW_DIR=<map met node_modules/playwright-core> WEBKIT=<pad naar webkit pw_run.sh> CHROMIUM=/usr/bin/chromium node tests/keten-browser.mjs`
  Schermafbeeldingen in `tests/uit/` (niet in git).
