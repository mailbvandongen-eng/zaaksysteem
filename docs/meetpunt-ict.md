# Meetpunt binnen de gemeente (voor ICT)

De ketenkaart op https://mailbvandongen-eng.github.io/zaaksysteem/keten.html laat per station een lampje zien.
Openbare stations (DigiD, e-loket, eDiensten) worden elk kwartier gemeten door GitHub.
Interne stations (Rx.Enterprise, Suite4SD, Centric BZ, DDS, Enable-U, Corsa, Rx.Front)
kunnen alleen vanuit het netwerk van de gemeente worden gemeten. Zonder meetpunt zet beheer of een keyuser
het lampje zelf met Nalopen (Ja/Nee). Een meetpunt maakt dat automatisch.

## Wat het meetpunt doet
Elk kwartier per station één verzoek naar het adres (endpoint). Het script kijkt:
- antwoordt het adres (en hoe snel)?
- is het certificaat geldig, past het bij het adres, en hoeveel dagen is het nog geldig?

Er gaan **geen adressen, servernamen of foutteksten met interne gegevens** naar buiten,
alleen per station: antwoordcode, reactietijd, aantal dagen dat het certificaat nog geldig is en een foutcode.
Het veld `url` moet je vóór het uploaden weghalen (zie stap 3).

## Inrichten
1. Een server binnen het netwerk met Node.js 20 of nieuwer, en uitgaand HTTPS naar `api.github.com`.
2. `intern.json` met per station het adres dat gemeten moet worden, apart voor productie (`stations`) en de testomgeving (`test`). Dit bestand blijft binnen:
   ```json
   { "stations": {
     "rxe": "https://<rx-enterprise>/…",
     "suite4sd": "https://<suite4sd>/…",
     "centricbz": "https://<centric-bz>/…",
     "enableu": "https://<enable-u>/…",
     "corsa": "https://<corsa>/…",
     "rxfront": "https://<rx-front>/…",
     "dds": "https://<dds>/…"
     },
     "test": {
     "rxe": "https://<rx-enterprise-test>/…",
     "dds": "https://<dds-test>/…"
   } }
   ```
   De namen links moeten precies zo blijven; ze horen bij de stations op de kaart.
3. Taak elk kwartier (cron of Taakplanner):
   ```sh
   node tools/keten-check.mjs --config intern.json --bron meetpunt-gemeente --out meting.json
   # adressen eruit halen
   node -e "const f='meting.json',s=JSON.parse(require('fs').readFileSync(f));for(const m of Object.values(s.stations))delete m.url;require('fs').writeFileSync(f,JSON.stringify(s))"
   # uploaden als status-intern.json op branch 'status'
   SHA=$(curl -s -H "Authorization: Bearer $TOKEN" https://api.github.com/repos/mailbvandongen-eng/zaaksysteem/contents/status-intern.json?ref=status | node -pe "JSON.parse(require('fs').readFileSync(0)).sha||''")
   curl -s -X PUT -H "Authorization: Bearer $TOKEN" https://api.github.com/repos/mailbvandongen-eng/zaaksysteem/contents/status-intern.json \
     -d "{\"message\":\"meetpunt\",\"branch\":\"status\",\"sha\":\"$SHA\",\"content\":\"$(base64 -w0 meting.json)\"}"
   ```
   `TOKEN` is een *fine-grained token* van GitHub met alleen schrijfrecht op de inhoud van deze ene repository.
   Bob maakt dat token aan en geeft het aan ICT.

Komt er twee uur geen meting binnen, dan worden de lampjes vanzelf weer grijs.
Dan staat er dus nooit een groen lampje terwijl er niet meer gemeten wordt.

## Zonder meetpunt
Beheer kan een lampje ook met de hand zetten in `data/storingen.json` (via GitHub, Bestand bewerken):
```json
{ "stations": { "rxe": { "niveau": "storing", "melding": "Certificaat verlopen, leverancier is bezig", "sinds": "2026-12-08" } } }
```
Niveaus: `ok`, `letop`, `storing`. Haal de regel weg als het weer werkt.
