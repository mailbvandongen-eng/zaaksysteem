// Storingswijzer: begin bij wat je ziet → stations in de volgorde waarin je ze naloopt.
// De oorzaken per station komen uit js/keten-data.js (check.oorzaken), zodat ze overal hetzelfde zijn.
const STORINGEN = [
    { id: 'scan', titel: 'Een scan komt niet in de werkvoorraad', lijn: 'aanvullen',
      eerst: 'Is het zaaktype aangesloten? Ja: kijk bij Dyanix en Rx.Enterprise. Nee: kijk bij Kofax en Corsa.',
      stations: ['dyanix', 'rxe', 'kofax', 'corsa'] },
    { id: 'formulier', titel: 'Een formulier komt niet aan als zaak', lijn: 'aanvragen',
      eerst: 'Gaat het om Burgerzaken (eDiensten)? Kijk dan ook bij Centric eDiensten en Centric Burgerzaken.',
      stations: ['digid', 'brp', 'simform', 'rxe', 'ediensten', 'centricbz'] },
    { id: 'gegevens', titel: 'Naam en adres worden niet ingevuld', lijn: 'aanvragen',
      eerst: 'Na inloggen wordt eerst de BRP gevraagd. Komt er geen antwoord, dan GBA-V.',
      stations: ['digid', 'brp', 'gbav'] },
    { id: 'oud', titel: 'Een systeem heeft oude persoonsgegevens', lijn: 'brpstroom',
      eerst: 'De systemen krijgen hun persoonsgegevens van DDS, en DDS wordt elke dag bijgewerkt vanuit de BRP.',
      stations: ['dds', 'brp'] },
    { id: 'pip', titel: 'De inwoner ziet een zaak of document niet op de PIP', lijn: 'inzien',
      eerst: 'Niks ingericht is niks zichtbaar. Kijk eerst of het zaaktype en documenttype openstaan in Enable-U (Naslag → Zaaktypen → Zichtbaar op de PIP).',
      stations: ['digid', 'pip', 'enableu', 'rxe'] },
    { id: 'upload', titel: 'Een stuk dat via de PIP is geüpload, komt niet bij de zaak', lijn: 'aanvullen',
      stations: ['pip', 'enableu', 'rxe'] },
    { id: 'notificatie', titel: 'De inwoner krijgt geen notificatie', lijn: 'antwoord',
      eerst: 'Notificaties worden per zaaktype ingericht. Bij een zaaktype dat niet is aangesloten gaat er een brief.',
      stations: ['rxe', 'mail'] },
    { id: 'kcc', titel: 'Het KCC ziet een zaak niet in Rx.Front', lijn: 'vragen',
      eerst: 'Alleen zaken van aangesloten zaaktypen staan in Rx.Enterprise, en dus in Rx.Front.',
      stations: ['rxfront', 'rxe'] },
    { id: 'status', titel: 'Een status uit het afhandelsysteem komt niet door', lijn: 'aanvragen',
      eerst: 'Statussen gaan via de koppeling ZS-DMS/StUF tussen het afhandelsysteem en Rx.Enterprise. Een verlopen certificaat of gewijzigd adres zet die stil.',
      stations: ['suite4sd', 'centricbz', 'rxe'] },
    { id: 'testpersonen', titel: 'Testpersonen zijn verdwenen in de testomgeving', lijn: 'brpstroom',
      eerst: 'Staat de koppeling test-DDS aan, dan maakt DDS alle gekoppelde testdatabases leeg als iemand testpersonen weggooit in Burgerzaken-test.',
      stations: ['dds', 'centricbz'] }
];
if (typeof module !== 'undefined') module.exports = { STORINGEN };
