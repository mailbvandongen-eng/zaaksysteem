// Testritten voor de ketentest (testomgeving). De trein is je testzaak: per station een opdracht en één vraag.
// Ja → station groen, trein rijdt door. Nee → trein stopt, je ziet de oorzaken (van de stap, anders van het station).
// Geen wachtwoorden in deze openbare site.
const TESTRITTEN = [
    {
        id: 'wmo', naam: 'Wmo-melding via preproductie', lijn: 'aanvragen',
        doel: 'Een Wmo-melding van formulier tot PIP: komt de zaak overal goed aan?',
        stappen: [
            { station: 'simform', titel: 'Formulier openen',
              opdracht: 'Open het testformulier Wmo-melding (DigiD) op preproductie. Dat lukt alleen binnen het netwerk van Westland.',
              link: ['Wmo-melding (DigiD) op preproductie', 'https://preproductie.gemeentewestland.nl/form/wmo-melding-digid/informatie-vooraf-0'],
              vraag: 'Opent het formulier?',
              oorzaken: ['Je zit niet op het netwerk van Westland: preproductie is alleen daar bereikbaar.', 'De testomgeving van SIMform is veranderd of tijdelijk niet beschikbaar.'] },
            { station: 'digid', titel: 'Inloggen met test-DigiD',
              opdracht: 'Het formulier stuurt je naar de test-DigiD van Logius. Log in met gebruikersnaam DonaldDuck. Wachtwoord: opvragen bij Bob.',
              vraag: 'Ben je ingelogd en terug op het formulier?' },
            { station: 'brp', titel: 'Persoonsgegevens',
              opdracht: 'Kijk of naam en adres van Donald Duck al zijn ingevuld.',
              vraag: 'Staan naam en adres er?' },
            { station: 'simform', titel: 'Versturen',
              opdracht: 'Vul het formulier in en verstuur het. Noteer het zaaknummer.',
              vraag: 'Krijg je een bevestiging met een zaaknummer?',
              oorzaken: ['Het formulier wordt niet afgeleverd bij Rx.Enterprise: certificaat of adres (endpoint) van de koppeling.', 'Het formulier of het zaaktype is in de testomgeving niet goed ingericht.'] },
            { station: 'rxe', titel: 'Zaak in het zaaksysteem',
              opdracht: 'Zoek de zaak op in Rx.Enterprise-test, op zaaknummer of op Donald Duck.',
              vraag: 'Staat de zaak erin, met zaaktype Wmo-melding?' },
            { station: 'suite4sd', titel: 'Naar het afhandelsysteem',
              opdracht: 'Zoek de zaak op in Suite4SD-test.',
              vraag: 'Is de zaak aangekomen in Suite4SD?' },
            { station: 'suite4sd', titel: 'Status terug',
              opdracht: 'Zet in Suite4SD een status, bijvoorbeeld "In behandeling".',
              vraag: 'Zie je die status terug in Rx.Enterprise?',
              oorzaken: ['De koppeling Suite4SD – Rx.Enterprise (ZS-DMS/StUF) werkt niet: certificaat of adres (endpoint).', 'De status is in het zaaktype niet gekoppeld.'] },
            { station: 'pip', titel: 'Zichtbaar op de PIP',
              opdracht: 'Log in op Mijn Westland test (de PIP) als Donald Duck.',
              link: ['Mijn Westland test (PIP)', 'https://mijn.gemeentewestland.simgroep-acceptatie.nl/'],
              vraag: 'Zie je de zaak met de juiste status?',
              oorzaken: ['Zaaktype of documenttype staat niet open in Enable-U: niks ingericht is niks zichtbaar.', 'Enable-U geeft niets door: certificaat of adres (endpoint) tussen Rx.Enterprise en Enable-U.'] },
            { station: 'mail', titel: 'Bericht aan de inwoner',
              opdracht: 'Kijk in de mailbox die je op het formulier hebt ingevuld.',
              vraag: 'Is er een bericht over de zaak binnengekomen?' }
        ]
    }
];
if (typeof module !== 'undefined') module.exports = { TESTRITTEN };
