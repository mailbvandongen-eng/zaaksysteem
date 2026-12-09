// Koppelingen in de keten: welk systeem praat met welk systeem (voor "Gekoppeld met" bij de ketens).
// van/naar = station-id's uit js/keten-data.js of js/data-systemen.js.
const KOPPELINGEN = [
    { van: 'digid', naar: 'simform', via: 'Inloggen (DigiD)' },
    { van: 'simform', naar: 'rxe', via: 'Aflevering van de aanvraag' },
    { van: 'ediensten', naar: 'cloudadapter', via: 'Centric Cloud Adapter' },
    { van: 'centricbz', naar: 'rxe', via: 'ZS-DMS / StUF-ZKN' },
    { van: 'suite4sd', naar: 'rxe', via: 'ZS-DMS / StUF-ZKN' },
    { van: 'rxe', naar: 'enableu', via: 'API (Enable-U)' },
    { van: 'enableu', naar: 'pip', via: 'API (Enable-U)' },
    { van: 'rxe', naar: 'rxfront', via: 'Zelfde database' },
    { van: 'brp', naar: 'dds', via: 'Dagelijkse update' },
    { van: 'dds', naar: 'centricbz', via: 'DDS-koppeling' },
    { van: 'mailbox', naar: 'rxe', via: 'E-mail, met de hand' },
    { van: 'kofax', naar: 'corsa', via: 'Scan naar werkvoorraad' },
    { van: 'rxe', naar: 'mail', via: 'E-mail, met de hand' }
];
if (typeof module !== 'undefined') module.exports = { KOPPELINGEN };
