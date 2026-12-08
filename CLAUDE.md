# Zaaksysteem Ketenvisualisatie - Gemeente Westland

## Opbouw (sinds 2.0.0, 8-12-2026)

- Doel (Bob 9-12, na afslanken): **inzicht** — gebruikers in het proces en hun plek, beheerders in de keten (architectuur, koppelingen, certificaten). Géén testtool: testritten, nalopen, dashboard en storingswijzer zijn weggehaald (versie 2.4.0 bewaard als git-tag `testtool-2.4.0`). Niet opnieuw zo'n kant op bouwen zonder Bob.
- Ingangen: **Start** (`index.html`, `js/start.js`), **Mijn rol** (`rol/beheer.html`, `rol/registratie.html`, `perspectief/*`, `componenten/pip.html`), **Architectuur** (`keten.html` ketenkaart, `koppelingen.html` certificaten en koppelingen uit `js/data-koppelingen.js` + metingen), **Aansluiten** (`implementatie/omzetten.html`, `stappenplan.html`, `7-vinkjes.html`), **Naslag** (`componenten/systemen.html`, `naslag/zaaktypen.html`, `naslag/begrippen.html`). `status.html`/`storing.html` sturen door naar `koppelingen.html`.
- Stations: `url` = productie, `testUrl` = testomgeving; de server meet beide elk kwartier (`tools/keten-push.sh`, timer `ketenkaart-meting`). `mis` = waar het mis kan gaan.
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

- Stations, lijnen en ritten ("Rijd mee" als uitleg): `js/keten-data.js`. Beoordeling metingen: `js/keten-status.js`. Tekenen: `js/keten.js` (geen lampjes), opmaak `css/keten.css`. Koppelingen: `js/data-koppelingen.js`, pagina `koppelingen.html` + `js/koppelingen.js`.
- Indeling (Bob, 8-12-2026): de vier vragen (aanvullen, vragen, aanvragen, inzien/toevoegen) + Antwoord + BRP-gegevens (DDS voedt Centric BZ, Suite4SD, Rx.E, SIMform). Alleen de huidige stand, geen "wordt gemaakt/gaat weg". Buiten beschouwing: andere mijn-omgevingen, Key2Belastingen, RX.Mission, Stratech, JVS, DiVault, DMS'en.
- Wissel `aangesloten`: ja → Dyanix → Rx.E, notificatie per mail; nee → Kofax → Corsa, brief. BZ: 9 producten aangesloten (`KETEN_AANGESLOTEN_BZ`, test bewaakt gelijk aan zaaktypenlijst), balieprocessen niet.
- Status op koppelingen.html (voorrang): `data/storingen.json` (melding beheer, `stations` = productie, `test`) > meting (`status-intern.json` van meetpunt ICT, of `status.json`) op branch `status`. Meting ouder dan 2 uur → grijs.
- "Waar het mis kan gaan" (`mis`) is een eerste versie; Bob kijkt na.
- Nooit interne adressen of servernamen in deze (openbare) repo zetten; een test bewaakt dat alleen `controle: 'auto'` een url heeft.
- Meting draait op twee plekken: Bobs server (`ketenkaart-meting.timer`, elk kwartier, `tools/keten-push.sh`; eenheden in `/root/server/system/etc/systemd/system/`) en de GitHub Action (vangnet; GitHub start geplande runs onbetrouwbaar). Beide overschrijven één commit op branch `status`.
- GitHub zet geplande Actions uit na 60 dagen zonder commits op `main`. Grijze lampjes met "te oud" → workflow weer aanzetten in het tabblad Actions.

### Testen
- Logica en gegevens: `node --test tests/`
- Browser (iPhone WebKit + desktop Chromium, licht/donker, ritten, paneel, cache):
  `PW_DIR=<map met node_modules/playwright-core> WEBKIT=<pad naar webkit pw_run.sh> CHROMIUM=/usr/bin/chromium node tests/keten-browser.mjs`
  Schermafbeeldingen in `tests/uit/` (niet in git).
