// Ketenkaart: stations, lijnen, ritten en checks (keten.html).
// Opbouw volgens de vier vragen van de inwoner: aanvullen, vragen, aanvragen, inzien of toevoegen.
// Plus: antwoord (post uit) en de bovenleiding BRP → DDS.
//
// controle: 'auto' (openbaar adres, gemeten), 'check' (systeem, niet van buitenaf te meten), 'geen' (mensen, kanalen, wissels)
// mis: waar het mis kan gaan (eerste versie, na te kijken door Bob)
// url = productie-adres, testUrl = adres in de testomgeving. De server meet beide elk kwartier
// (antwoordt het adres, hoe lang is het certificaat nog geldig) → koppelingen.html.

const KETEN_AANGESLOTEN_BZ = 9; // aantal BZ-producten in Rx.Enterprise (Bob, 8-12-2026); test bewaakt dat dit gelijk is aan js/data-zaaktypen.js

const KETEN_STATIONS = {
    // ---- kanalen en mensen ----
    post:        { naam: 'Post en e-mail', type: 'kanaal', controle: 'geen',
                   wat: 'Post en e-mail van de inwoner.' },
    balie:       { naam: 'Balie', type: 'kanaal', controle: 'geen',
                   wat: 'Papier dat aan de balie wordt ingeleverd.' },
    telefoon:    { naam: 'Telefonie (KCC)', type: 'kanaal', controle: 'geen',
                   wat: 'De inwoner belt het KCC.' },
    inwoner:     { naam: 'Inwoner of bedrijf', type: 'kanaal', controle: 'geen',
                   wat: 'Bekijkt de zaak of voegt iets toe.' },
    teamreg:     { naam: 'Team Registratie', type: 'mens', controle: 'geen',
                   wat: 'Opent, sorteert en scant alle post.' },
    behandelaar: { naam: 'Behandelaar', type: 'mens', controle: 'geen',
                   wat: 'Rondt de zaak af en stuurt bericht.' },
    brief:       { naam: 'Brief per post', type: 'kanaal', controle: 'geen',
                   wat: 'Voor zaaktypen die niet zijn aangesloten.' },

    // ---- de wissel ----
    aangesloten: { naam: 'Zaaktype aangesloten?', type: 'wissel', controle: 'geen',
                   wat: 'Aangesloten zaaktypen staan in Rx.Enterprise.',
                   wissel: [
                       ['Ja', 'Dyanix → Rx.Enterprise. Bericht per e-mail.'],
                       ['Nee', 'Kofax → Corsa. Bericht per brief.'],
                       ['Burgerzaken', KETEN_AANGESLOTEN_BZ + ' producten aangesloten, balieprocessen niet.']
                   ] },

    // ---- systemen ----
    website:     { naam: 'Gemeentewestland.nl', leverancier: 'Gemeente Westland', type: 'systeem', controle: 'auto',
                   url: 'https://www.gemeentewestland.nl/',
                   wat: 'Links naar de formulieren.',
                   mis: ['Website onbereikbaar', 'Certificaat verlopen'] },
    digid:       { naam: 'DigiD', leverancier: 'Logius', type: 'systeem', controle: 'auto',
                   url: 'https://www.digid.nl/',
                   testUrl: 'https://preprod1.digid.nl/inloggen',
                   wat: 'Inloggen voor inwoners.',
                   mis: ['Storing bij Logius', 'Certificaat of aansluiting verlopen'] },
    brp:         { naam: 'BRP', leverancier: 'RvIG', type: 'systeem', controle: 'check',
                   wat: 'Persoonsgegevens na inloggen.',
                   mis: ['Geen antwoord: GBA-V neemt het over', 'Certificaat of adres gewijzigd'] },
    gbav:        { naam: 'GBA-V', leverancier: 'RvIG', type: 'systeem', controle: 'check',
                   wat: 'Terugval als de BRP niet antwoordt.',
                   mis: ['Storing bij RvIG', 'Certificaat verlopen'] },
    dds:         { naam: 'DDS', leverancier: 'Centric', type: 'systeem', controle: 'check',
                   wat: 'Geeft elke dag de BRP-gegevens door aan de systemen.',
                   mis: ['Dagelijkse update mislukt', 'Koppeling naar een systeem staat uit', 'Test: koppeling test-DDS aan? Weggegooide testpersonen verdwijnen dan overal'] },
    simform:     { naam: 'SIMform', leverancier: 'SIMgroep', type: 'systeem', controle: 'auto',
                   url: 'https://loket.gemeentewestland.nl/',
                   testUrl: 'https://preproductie.gemeentewestland.nl/',
                   wat: 'Formulieren sociaal domein.',
                   mis: ['Storing bij SIMgroep', 'Komt niet aan in Rx.Enterprise: certificaat of adres'] },
    ediensten:   { naam: 'Centric eDiensten', leverancier: 'Centric', type: 'systeem', controle: 'auto',
                   url: 'https://edienstenburgerzaken.gemeentewestland.nl/Uittreksel/Login/',
                   wat: 'Formulieren Burgerzaken.',
                   mis: ['Storing bij Centric', 'Inloggen lukt niet: kijk bij DigiD'] },
    centricbz:   { naam: 'Centric Burgerzaken', leverancier: 'Centric', type: 'systeem', controle: 'check',
                   wat: 'Afhandelsysteem Burgerzaken.',
                   mis: ['Cloud Adapter geeft niets door', 'Centric BZ onbereikbaar'] },
    rxe:         { naam: 'Rx.Enterprise', leverancier: 'Roxit', type: 'systeem', controle: 'check',
                   wat: 'Het zaaksysteem.',
                   mis: ['Koppeling met afhandelsysteem: certificaat of adres', 'Rx.Enterprise onbereikbaar'] },
    suite4sd:    { naam: 'Suite4SD', leverancier: 'Centric', type: 'systeem', controle: 'check',
                   wat: 'Afhandelsysteem sociaal domein.',
                   mis: ['Koppeling met Rx.Enterprise: certificaat of adres', 'Zaaktype niet ingericht'] },
    dyanix:      { naam: 'Dyanix', leverancier: 'Dyanix', type: 'scanner', controle: 'check',
                   wat: 'Scanner voor aangesloten zaaktypen.',
                   mis: ['Scanner geeft een fout', 'Levert niet af bij Rx.Enterprise'] },
    kofax:       { naam: 'Kofax', leverancier: 'Kofax (nu Tungsten Automation)', type: 'scanner', controle: 'check',
                   wat: 'Scanner voor niet-aangesloten zaaktypen.',
                   mis: ['Scanner geeft een fout', 'Levert niet af bij Corsa'] },
    corsa:       { naam: 'Corsa', leverancier: 'BCT', type: 'systeem', controle: 'check',
                   wat: 'Werkvoorraad voor niet-aangesloten zaaktypen.',
                   mis: ['Corsa onbereikbaar', 'Geen rechten op de werkvoorraad'] },
    rxfront:     { naam: 'Rx.Front', leverancier: 'Roxit', type: 'systeem', controle: 'check',
                   wat: 'Klantbeeld voor het KCC.',
                   mis: ['Rx.Enterprise onbereikbaar', 'Rx.Front geeft een fout'] },
    enableu:     { naam: 'Enable-U', leverancier: 'Enable-U', type: 'koppeling', controle: 'check',
                   wat: 'Bepaalt wat de inwoner op de PIP ziet.',
                   mis: ['Certificaat of adres', 'Niet ingesteld: dan zie je niets'] },
    pip:         { naam: 'Centrale PIP', leverancier: 'SIMgroep', type: 'systeem', controle: 'check',
                   wat: 'De inwoner volgt de zaak en stuurt stukken na.',
                   mis: ['Inloggen lukt niet: kijk bij DigiD', 'Niets te zien: kijk bij Enable-U'] },
    mail:        { naam: 'Notificatie per e-mail', leverancier: 'Rx.Enterprise', type: 'systeem', controle: 'check',
                   wat: 'E-mail aan de inwoner in plaats van een brief.',
                   mis: ['Niet ingesteld voor het zaaktype', 'Komt in de spam'] }
};

// Lijnen: knopen met rij (r) en spoor (t), verbindingen [van, naar] en ritten.
const KETEN_LIJNEN = [
    {
        id: 'aanvullen', naam: 'Aanvullen', vraag: 'Ik wil iets aanvullen', kleur: '#6D4C41',
        knopen: [
            { s: 'post', r: 0, t: 0 },
            { s: 'balie', r: 1, t: 1 },
            { s: 'teamreg', r: 2, t: 0, sub: 'postkamer' },
            { s: 'aangesloten', r: 3, t: 0 },
            { s: 'dyanix', r: 4, t: 0, sub: 'ja' },
            { s: 'kofax', r: 5, t: 1, sub: 'nee' },
            { s: 'corsa', r: 6, t: 1, sub: 'werkvoorraad BZ / SD' },
            { s: 'pip', r: 7, t: 2, sub: 'aangesloten: stuk uploaden' },
            { s: 'enableu', r: 8, t: 2 },
            { s: 'rxe', r: 9, t: 0, sub: 'werkvoorraad BZ / SD' }
        ],
        verbindingen: [['post','teamreg'],['balie','teamreg'],['teamreg','aangesloten'],['aangesloten','dyanix'],['dyanix','rxe'],
            ['aangesloten','kofax'],['kofax','corsa'],['pip','enableu'],['enableu','rxe']],
        ritten: [
            { naam: 'Brief, zaaktype aangesloten', stops: [
                ['post', 'Een inwoner stuurt per post een stuk na voor een lopende aanvraag.'],
                ['teamreg', 'Team Registratie opent de brief in de postkamer.'],
                ['aangesloten', 'Het zaaktype is aangesloten op het zaaksysteem: ja.'],
                ['dyanix', 'De brief gaat door de Dyanix-scanner.'],
                ['rxe', 'De scan komt in de werkvoorraad BZ of SD in Rx.Enterprise, bij de zaak.']
            ] },
            { naam: 'Papier aan de balie', stops: [
                ['balie', 'Een inwoner levert een stuk in aan de balie. Ook bij aangesloten zaaktypen moet dat kunnen.'],
                ['teamreg', 'De balie geeft het stuk aan de postkamer van Team Registratie.'],
                ['aangesloten', 'Het zaaktype is aangesloten: ja.'],
                ['dyanix', 'Het stuk gaat door de Dyanix-scanner.'],
                ['rxe', 'De scan komt in de werkvoorraad in Rx.Enterprise.']
            ] },
            { naam: 'Stuk nasturen via de PIP', stops: [
                ['pip', 'Bij een aangesloten zaaktype kan de inwoner een stuk ook zelf uploaden op de PIP.'],
                ['enableu', 'Enable-U geeft het stuk door.'],
                ['rxe', 'Het stuk staat direct bij de zaak in Rx.Enterprise. Geen scanner nodig.']
            ] },
            { naam: 'Brief, zaaktype niet aangesloten', stops: [
                ['post', 'Er komt een brief binnen voor een proces dat nog niet zaakgericht werkt.'],
                ['teamreg', 'Team Registratie opent de brief.'],
                ['aangesloten', 'Het zaaktype is niet aangesloten: nee.'],
                ['kofax', 'De brief gaat door de Kofax-scanner.'],
                ['corsa', 'De scan komt in de werkvoorraad BZ of SD in Corsa.']
            ] }
        ]
    },
    {
        id: 'vragen', naam: 'Vragen', vraag: 'Ik wil iets vragen', kleur: '#00838F',
        knopen: [
            { s: 'telefoon', r: 0, t: 0 },
            { s: 'rxfront', r: 1, t: 0, sub: 'integraal klantbeeld' },
            { s: 'rxe', r: 2, t: 0, sub: 'zelfde database als de PIP' }
        ],
        verbindingen: [['telefoon','rxfront'],['rxfront','rxe']],
        ritten: [{ naam: 'Inwoner belt over de status', stops: [
            ['telefoon', 'Een inwoner belt: hoe staat het met mijn aanvraag?'],
            ['rxfront', 'De KCC-medewerker zoekt op postcode en huisnummer in Rx.Front.'],
            ['rxe', 'Rx.Front haalt de zaken, de status en de behandelaar uit Rx.Enterprise.']
        ] }]
    },
    {
        id: 'aanvragen', naam: 'Aanvragen', vraag: 'Ik wil iets aanvragen', kleur: '#1565C0',
        knopen: [
            { s: 'website', r: 0, t: 0 },
            { s: 'simform', r: 1, t: 0, sub: 'formulier sociaal domein' },
            { s: 'ediensten', r: 2, t: 1, sub: 'formulier Burgerzaken' },
            { s: 'digid', r: 3, t: 0, sub: 'inloggen' },
            { s: 'centricbz', r: 4, t: 1, sub: 'alleen Burgerzaken' },
            { s: 'rxe', r: 5, t: 0 },
            { s: 'pip', r: 6, t: 0, sub: 'inwoner volgt de zaak' },
            { s: 'rxfront', r: 7, t: 1, sub: 'KCC ziet de zaak' }
        ],
        verbindingen: [['website','simform'],['website','ediensten'],['simform','digid'],['ediensten','digid'],
            ['digid','rxe'],['digid','centricbz'],['centricbz','rxe'],['rxe','pip'],['rxe','rxfront']],
        ritten: [
            { naam: 'Burgerzaken: uittreksel BRP', stops: [
                ['website', 'Een inwoner zoekt op de website hoe je een uittreksel aanvraagt.'],
                ['ediensten', 'Het formulier opent in Centric eDiensten.'],
                ['digid', 'De inwoner logt in met DigiD.'],
                ['centricbz', 'De aanvraag komt binnen in Centric Burgerzaken.'],
                ['rxe', 'De zaak staat ook in Rx.Enterprise.'],
                ['pip', 'De inwoner volgt de zaak op de PIP.'],
                ['rxfront', 'Het KCC ziet de zaak in Rx.Front.']
            ] },
            { naam: 'Sociaal domein: aanvraag GPK', stops: [
                ['website', 'Een inwoner wil een gehandicaptenparkeerkaart.'],
                ['simform', 'Het formulier opent in SIMform.'],
                ['digid', 'De inwoner logt in met DigiD.'],
                ['rxe', 'SIMform levert de aanvraag af. Rx.Enterprise maakt er een zaak van.'],
                ['pip', 'De inwoner volgt de zaak op de PIP.'],
                ['rxfront', 'Het KCC ziet de zaak in Rx.Front.']
            ] }
        ]
    },
    {
        id: 'inzien', naam: 'Inzien of toevoegen', vraag: 'Ik wil iets inzien of toevoegen', kleur: '#7B1FA2',
        knopen: [
            { s: 'inwoner', r: 0, t: 0 },
            { s: 'digid', r: 1, t: 0, sub: 'inloggen' },
            { s: 'pip', r: 2, t: 0 },
            { s: 'enableu', r: 3, t: 0 },
            { s: 'rxe', r: 4, t: 0, sub: 'zelfde database als Rx.Front' }
        ],
        verbindingen: [['inwoner','digid'],['digid','pip'],['pip','enableu'],['enableu','rxe']],
        ritten: [{ naam: 'Stuk toevoegen op de PIP', stops: [
            ['inwoner', 'De behandelaar heeft een stuk nodig. De inwoner wil het toevoegen.'],
            ['digid', 'De inwoner logt in met DigiD.'],
            ['pip', 'Op de PIP opent de inwoner de zaak en uploadt het stuk.'],
            ['enableu', 'Enable-U geeft het stuk door.'],
            ['rxe', 'Het stuk staat bij de zaak in Rx.Enterprise. De behandelaar ziet het.']
        ] }]
    },
    {
        id: 'antwoord', naam: 'Antwoord', vraag: 'De gemeente stuurt bericht', kleur: '#827717',
        knopen: [
            { s: 'behandelaar', r: 0, t: 0 },
            { s: 'aangesloten', r: 1, t: 0 },
            { s: 'rxe', r: 2, t: 0, sub: 'maakt de notificatie' },
            { s: 'mail', r: 3, t: 0, sub: 'ja' },
            { s: 'pip', r: 4, t: 0, sub: 'stuk staat klaar' },
            { s: 'brief', r: 5, t: 1, sub: 'nee' }
        ],
        verbindingen: [['behandelaar','aangesloten'],['aangesloten','rxe'],['rxe','mail'],['mail','pip'],['aangesloten','brief']],
        ritten: [
            { naam: 'Besluit, zaaktype aangesloten', stops: [
                ['behandelaar', 'De behandelaar rondt de zaak af met een besluit.'],
                ['aangesloten', 'Het zaaktype is aangesloten: ja.'],
                ['rxe', 'Rx.Enterprise zet het besluit bij de zaak en maakt een notificatie.'],
                ['mail', 'De inwoner krijgt een e-mail: er staat iets voor u klaar.'],
                ['pip', 'De inwoner leest het besluit op de PIP.']
            ] },
            { naam: 'Besluit, niet aangesloten', stops: [
                ['behandelaar', 'De behandelaar rondt de zaak af met een besluit.'],
                ['aangesloten', 'Het zaaktype is niet aangesloten: nee.'],
                ['brief', 'Het besluit gaat als brief per post naar de inwoner.']
            ] }
        ]
    },
    {
        id: 'brpstroom', naam: 'BRP-gegevens', vraag: 'De stroom onder alles', kleur: '#455A64',
        knopen: [
            { s: 'brp', r: 0, t: 0 },
            { s: 'dds', r: 1, t: 0, sub: 'elke dag bijgewerkt' },
            { s: 'centricbz', r: 2, t: 0 },
            { s: 'suite4sd', r: 3, t: 1 },
            { s: 'rxe', r: 4, t: 2 },
            { s: 'simform', r: 5, t: 3 }
        ],
        verbindingen: [['brp','dds'],['dds','centricbz'],['dds','suite4sd'],['dds','rxe'],['dds','simform']],
        opmerking: 'dds',
        ritten: [{ naam: 'Een verhuizing', stops: [
            ['brp', 'Een inwoner is verhuisd. Het nieuwe adres staat in de BRP.'],
            ['dds', 'Vannacht haalt DDS de wijziging op.'],
            ['centricbz', 'DDS geeft het nieuwe adres door aan Centric Burgerzaken…'],
            ['suite4sd', '…aan Suite4SD…'],
            ['rxe', '…aan Rx.Enterprise…'],
            ['simform', '…en aan SIMform. Valt DDS uit, dan hebben al deze systemen oude gegevens.']
        ] }]
    }
];

if (typeof module !== 'undefined') module.exports = { KETEN_STATIONS, KETEN_LIJNEN, KETEN_AANGESLOTEN_BZ };
