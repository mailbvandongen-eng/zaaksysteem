// Architectuur: de koppelingen in de keten. Waar gaat iets van het ene systeem naar het andere,
// en waar kan het misgaan (certificaten, adressen). Bronnen: deze site en Bob.
// van/naar = station-id's uit js/keten-data.js.
const KOPPELINGEN = [
    { van: 'digid', naar: 'simform', via: 'Inloggen (DigiD)', wat: 'De inwoner logt in bij het formulier. Daarna worden de persoonsgegevens opgevraagd bij de BRP; geeft die geen antwoord, dan GBA-V.',
      let: ['Het certificaat of de instelling van de aansluiting bij Logius is verlopen of gewijzigd.', 'Landelijke storing bij Logius.'] },
    { van: 'simform', naar: 'rxe', via: 'Aflevering van de aanvraag', wat: 'Het formulier levert de aanvraag direct af bij Rx.Enterprise, dat er een zaak van maakt.',
      let: ['Certificaat of adres (endpoint) van de koppeling verlopen of gewijzigd: de aanvraag komt niet aan.'] },
    { van: 'ediensten', naar: 'cloudadapter', via: 'Centric Cloud Adapter', wat: 'Aanvragen uit eDiensten gaan naar het tussenstation in het eigen netwerk. Dat maakt de zaak aan in Centric Burgerzaken en vraagt een zaaknummer bij Rx.Enterprise.',
      let: ['De Cloud Adapter geeft niets door.', 'Certificaat of adres tussen eDiensten en de Cloud Adapter gewijzigd.'] },
    { van: 'centricbz', naar: 'rxe', via: 'ZS-DMS / StUF-ZKN', wat: 'Zaken, statussen en documenten van aangesloten Burgerzaken-producten gaan heen en weer.',
      let: ['Certificaat of adres (endpoint) verlopen of gewijzigd: statussen en documenten komen niet door.'] },
    { van: 'suite4sd', naar: 'rxe', via: 'ZS-DMS / StUF-ZKN', wat: 'Zaken en statussen van het sociaal domein gaan heen en weer.',
      let: ['Certificaat of adres (endpoint) verlopen of gewijzigd.', 'Zaaktype of status niet ingericht in Suite4SD.'] },
    { van: 'rxe', naar: 'enableu', via: 'API (Enable-U)', wat: 'Zaken en documenten gaan via Enable-U naar de PIP. Per zaaktype en documenttype is ingesteld wat de inwoner ziet; geüploade stukken gaan de andere kant op.',
      let: ['Certificaat of adres tussen Rx.Enterprise en Enable-U.', 'Niet ingericht: niks ingericht is niks zichtbaar. Dat is een instelling, geen storing.'] },
    { van: 'enableu', naar: 'pip', via: 'API (Enable-U)', wat: 'De PIP toont wat Enable-U doorgeeft.',
      let: ['Certificaat of adres tussen Enable-U en de PIP.'] },
    { van: 'rxe', naar: 'rxfront', via: 'Zelfde database', wat: 'Rx.Front leest uit de database van Rx.Enterprise, net als de PIP.',
      let: ['Is Rx.Enterprise niet bereikbaar, dan ziet ook het KCC niets.'] },
    { van: 'brp', naar: 'dds', via: 'Dagelijkse update', wat: 'Elke dag haalt DDS de wijzigingen uit de BRP.',
      let: ['De dagelijkse update is mislukt: alle gekoppelde systemen hebben oude gegevens.'] },
    { van: 'dds', naar: 'centricbz', via: 'DDS-koppeling', wat: 'DDS voedt Centric Burgerzaken, Suite4SD, Rx.Enterprise en SIMform met BRP-gegevens.',
      let: ['De koppeling naar één systeem staat uit of werkt niet.', 'Testomgeving: staat de koppeling test-DDS aan, dan werkt het weggooien van testpersonen door in alle gekoppelde testsystemen.'] },
    { van: 'dyanix', naar: 'rxe', via: 'Scan naar werkvoorraad', wat: 'Post voor aangesloten zaaktypen komt na het scannen in de werkvoorraad van Rx.Enterprise.',
      let: ['Dyanix levert niet af bij Rx.Enterprise.'] },
    { van: 'kofax', naar: 'corsa', via: 'Scan naar werkvoorraad', wat: 'Post voor zaaktypen die niet zijn aangesloten komt in de werkvoorraad van Corsa.',
      let: ['Kofax levert niet af bij Corsa.'] },
    { van: 'rxe', naar: 'mail', via: 'Notificatie', wat: 'Bij aangesloten zaaktypen stuurt het zaaksysteem de inwoner een e-mail in plaats van een brief.',
      let: ['Notificatie niet ingericht voor het zaaktype.', 'Mail komt niet aan of in de spam.'] }
];
if (typeof module !== 'undefined') module.exports = { KOPPELINGEN };
