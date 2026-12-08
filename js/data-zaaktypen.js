// Naslag: zaaktypen. Eén bron voor de pagina Zaaktypen, Ketenafstemming, de zoekfunctie en de spoorbaan.
// Bron: Ketenafstemming (live zaaktypen, roadmap, Enable-U-filter) en Bob (8-12-2026: balieprocessen niet aangesloten).
// status: live (aangesloten) | gepland | niet

const ZAAKTYPE_DOMEINEN = ['Burgerzaken', 'Sociaal domein', 'Wonen', 'Algemeen', 'Overig'];

const ZAAKTYPEN = [
    { naam: "Klachtafhandeling", domein: "Algemeen", status: 'live' },
    { naam: "Woo-verzoek", domein: "Algemeen", status: 'live' },
    { naam: "Document inkomend (Team Registratie)", domein: "Algemeen", status: 'live' },
    { naam: "Klantcontact", domein: "Algemeen", status: 'live' },
    { naam: "Starterslening", domein: "Wonen", status: 'live' },
    { naam: "Blijverslening", domein: "Wonen", status: 'live' },
    { naam: "Huisvestingsvergunning", domein: "Wonen", status: 'live' },
    { naam: "Leegstandsvergunning", domein: "Wonen", status: 'live' },
    { naam: "Urgentieverklaring woning", domein: "Wonen", status: 'live' },
    { naam: "Urgentieverklaring eenmalig aanbod", domein: "Wonen", status: 'live' },
    { naam: "Aanmelding maatschappelijke uitstroom", domein: "Wonen", status: 'live' },
    { naam: "Contactverbod (VPD)", domein: "Overig", status: 'live' },
    { naam: "Verstrekkingsbeperking", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Wijziging aanschrijfnaam", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Doorgeven verhuizing", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Emigratie", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Aangifte geboorte", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Aangifte overlijden", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Aanvragen reisdocument", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Afschrift burgerlijke stand", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: "Uittreksel BRP", domein: "Burgerzaken", status: 'live', systeem: 'centricbz', kanaal: 'Centric eDiensten' },
    { naam: 'Gehandicaptenparkeerkaart (GPK)', domein: 'Sociaal domein', status: 'live', systeem: 'suite4sd', kanaal: 'SIMform' },
    { naam: 'Balieprocessen (zoals verhuizen aan de balie)', domein: 'Burgerzaken', status: 'niet', systeem: 'centricbz', zoekwoorden: 'verhuizing verhuizen balie',
      toelichting: 'Blijven in Centric Burgerzaken. De zaak wordt direct gesloten en de documenten komen pas later; dat is nu nog te ingewikkeld. Welke route nagezonden post volgt, wordt nog uitgezocht.' },
    { naam: 'WMO melding', domein: 'Sociaal domein', status: 'gepland', systeem: 'suite4sd', toelichting: 'Zorg: gestart, volgt na GPK.' },
    { naam: 'WMO aanvragen', domein: 'Sociaal domein', status: 'gepland', systeem: 'suite4sd', toelichting: 'Zorg: gestart, volgt na GPK.' },
    { naam: 'Inkomen', domein: 'Sociaal domein', status: 'gepland', systeem: 'suite4sd', toelichting: 'Gelijktijdig met Zorg vanwege Participatiewet in Balans.' },
    { naam: 'Schuldhulpverlening', domein: 'Sociaal domein', status: 'gepland', systeem: 'stratech', toelichting: 'Gestart: afspraken met de leverancier over de koppeling. Moet klaar zijn vóór de overgang naar de cloud.' },
    { naam: 'Inburgering', domein: 'Sociaal domein', status: 'gepland', toelichting: 'Volgende fase.' },
    { naam: 'Jeugd (JVS)', domein: 'Sociaal domein', status: 'gepland', systeem: 'jvs', toelichting: 'Volgende fase.' },
    { naam: 'Begraven', domein: 'Overig', status: 'gepland', systeem: 'begraven', toelichting: 'Volgende fase.' }
];

// Enable-U: per zaaktype welke documenttypen op de PIP zichtbaar zijn (niks ingericht = niks zichtbaar).
const PIP_FILTER = [
    { code: "B0327", naam: "Geboorte aangifte", documenttypen: [["Aangifte geboorte","BE00017663"],["Afschrift akte naamskeuze","BE00002048"],["Donorverklaring","LB00000600"],["Erkenningsakte","BE00002052"],["Geboortebewijs","LB00000598"],["Kopie buitenlands paspoort","LB00000599"],["Kopie identiteitsbewijs","BE00017662"],["Overig stuk inkomend","BE00006583"]] },
    { code: "B0360", naam: "Overlijdensmelding", documenttypen: [["Aangifte overlijden","BE00002278"],["Kopie identiteitsbewijs","BE00017154"],["Overig stuk inkomend","BE00006649"],["Verklaring overlijden","BE00002302"]] },
    { code: "B0268", naam: "Reisdocument", documenttypen: [["Aanvraag formulier","BE00005850"],["Kopie identiteitsbewijs","BE00018251"],["Overig stuk inkomend","BE00006454"],["Toestemmingsverklaring","BE00021704"]] },
    { code: "B0280", naam: "Volmacht verkiezingen", documenttypen: [["Aanvraag formulier","BE00017298"],["Formulier instemming gemachtigde","LB00000603"],["Overig stuk inkomend","BE00006484"],["Volmachtbewijs","BE00001715"]] },
    { code: "B0366", naam: "BRP verhuizing aangifte", documenttypen: [["Verhuizing aangifte","BE00018190"],["Toestemming hoofdbewoner","BE00002315"],["Overig stuk inkomend","BE00006658"],["Kopie identiteitsbewijs","BE00002316"],["Kopie huurovereenkomst","BE00018191"],["Eigendomsbewijs","BE00002319"]] },
    { code: "B1425", naam: "Doorgeven vertrek naar het buitenland", documenttypen: [["Aangifte","BE00010782"],["Overig stuk inkomend","BE00010783"]] },
    { code: "B0328", naam: "BRP persoonsgegevens verstrekkingsbeperking", documenttypen: [["Aanvraag formulier","BE00002054"],["Kopie identiteitsbewijs","BE00017664"],["Overig stuk inkomend","BE00006586"],["Toekenning","BE00002055"],["Verklaring te ondertekenen door aanvrager","LB00000597"]] },
    { code: "B0348", naam: "BRP naamgebruikgegeven mutatie", documenttypen: [["Aanvraag formulier","BE00002168"],["Kennisgeving mutatie naamgebruik","BE00002164"],["Kopie identiteitsbewijs","BE00017668"],["Overig stuk inkomend","BE00006619"],["Verklaring te ondertekenen door aanvrager","LB00000596"]] },
    { code: "B0259", naam: "Document Burgerlijke Stand", documenttypen: [["Aanvraag formulier","BE00001494"],["Overig stuk inkomend","BE00006433"]] },
    { code: "B0255", naam: "BRP uittreksel", documenttypen: [["Aanvraag formulier","BE00005849"],["Overig stuk inkomend","BE00006424"]] },
    { code: "B0276", naam: "Reisdocument vermissing/diefstal", documenttypen: [["Aanvraag formulier","BE00017147"],["Kopie identiteitsbewijs","BE00017534"],["Overig stuk inkomend","BE00006475"],["Proces-verbaal","BE00017148"]] },
    { code: "B1628", naam: "Vervangende stempas", documenttypen: [["Aanvraag formulier","BE00014450"],["Overig stuk inkomend","BE00014457"]] },
    { code: "B0275", naam: "Verklaring omtrent gedrag (VOG)", documenttypen: [["Aanvraag formulier","BE00001645"],["Kopie identiteitsbewijs","BE00017540"],["Overig stuk inkomend","BE00006472"]] },
];

if (typeof module !== 'undefined') module.exports = { ZAAKTYPEN, ZAAKTYPE_DOMEINEN, PIP_FILTER };
