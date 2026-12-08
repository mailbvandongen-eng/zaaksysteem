# Zaaksysteem Ketenvisualisatie - Gemeente Westland

## Opbouw (sinds 2.0.0, 8-12-2026)

- Ingangen in deze volgorde (Bob 8-12: logische volgorde, ketentest achteraan als checklist bij testen; vooral voor beheerders en keyusers, ook ontwikkelaar en projectleider): **Start** (`index.html`, inleiding + stand van zaken + vier vragen, `js/start.js`), **Mijn rol** (`rol/beheer.html`, `rol/registratie.html`, `perspectief/*`, `componenten/pip.html`), **Aansluiten** (`implementatie/*`), **Naslag** (`componenten/systemen.html`, `naslag/zaaktypen.html`, `naslag/begrippen.html`), **Status** (`status.html` dashboard productie+test, `storing.html` storingswijzer uit `js/data-storingen.js`, `keten.html` ketentest = alleen testomgeving). Aansluiten begint met `implementatie/omzetten.html` (wat verandert er, afvinklijst).
- Doel (Bob 8-12): openbaar, voor inzicht; geen teamtool, geen namen. Test vs productie: `url` = productie (server meet), `testUrl` = test (server meet van buitenaf), `testBrowser` = browser van de bezoeker (alleen binnen Westland-netwerk). `bepaalLampjes(..., 'prod'|'test')`; eigen checks en browser tellen alleen voor test. Testgegevens in `KETEN_TESTINFO` (nooit wachtwoorden).
- Ketentest = testritten (`js/data-testritten.js`, `js/testrit.js`): de trein is de testzaak; Ja → door, Nee → stopt met oorzaken. Nieuwe testrit = nieuw item in `TESTRITTEN` (stappen op bestaande stations). Bob 9-12: spoorbaan blijft, maar trein = testzaak, geen belofte van automatisch toezicht.
- Elke pagina: `<body data-sectie=".." data-pagina="..">` + `<div id="zs-kop"></div><script src="js/site.js?v=..."></script>`. `js/site.js` maakt kop, submenu, tabbalk (telefoon), zoeken, versie, wijzigingen-scherm en update-melding. Opmaak in `css/site.css` (ook donker). Nieuwe pagina → ook in `SECTIES` in `js/site.js`.
- Eén bron voor gegevens: `js/data-systemen.js`, `js/data-zaaktypen.js` (incl. Enable-U-filter), `js/data-begrippen.js`, `js/keten-data.js`. Pagina's renderen via `js/naslag.js`. Niet dubbel in HTML zetten.
- Zoekindex van de tekstpagina's: `node tools/zoekindex.mjs` na elke tekstwijziging (geeft koppen ook een id).
- Versie (semver) op één plek: `node tools/versie.mjs 2.0.1` zet `js/site.js`, `versie.json` en alle `?v=`. Bovenste item in `js/changelog.js` krijgt dezelfde `versie`.
- Geen inloggegevens in deze openbare repo (test bewaakt dat).

## Changelog bijwerken (VERPLICHT)

Bij **elke wijziging** aan de website moet de changelog worden bijgewerkt in `js/changelog.js` (met `versie`, zie hierboven).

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
