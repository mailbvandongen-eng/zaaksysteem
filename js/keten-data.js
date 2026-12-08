// Ketenkaart: stations, lijnen, ritten en checks (keten.html).
// Opbouw volgens de vier vragen van de inwoner: aanvullen, vragen, aanvragen, inzien of toevoegen.
// Plus: antwoord (post uit) en de bovenleiding BRP → DDS.
//
// controle:
//   'auto'  → GitHub Action meet het openbare adres (url) elk kwartier, én keyuser kan checken
//   'check' → alleen via de check van beheer/keyuser (Doet het het? ja/nee)
//   'geen'  → geen lampje (mensen, kanalen, wissels)
// check: { vraag, test, oorzaken: [..] } — oorzaken zijn een eerste versie, nog na te kijken door Bob.
//
// Twee omgevingen: productie (url) en test (testUrl). De ketentest (keten.html) is alleen voor de testomgeving;
// het dashboard (status.html) toont beide naast elkaar.
//   testUrl     → server meet elk kwartier van buitenaf (antwoordt de server, certificaat)
//   testBrowser → de browser van de bezoeker probeert het adres; lukt alleen binnen het netwerk van Westland

const KETEN_AANGESLOTEN_BZ = 9; // aantal BZ-producten in Rx.Enterprise (Bob, 8-12-2026); test bewaakt dat dit gelijk is aan js/data-zaaktypen.js

const KETEN_STATIONS = {
    // ---- kanalen en mensen ----
    post:        { naam: 'Post en e-mail', type: 'kanaal', controle: 'geen',
                   wat: 'Documenten die per post of e-mail binnenkomen. De inwoner wil iets aanvullen.' },
    balie:       { naam: 'Balie', type: 'kanaal', controle: 'geen',
                   wat: 'De inwoner levert papieren stukken in aan de balie. Die gaan naar de postkamer van Team Registratie.' },
    telefoon:    { naam: 'Telefonie (KCC)', type: 'kanaal', controle: 'geen',
                   wat: 'De inwoner belt met een vraag.' },
    inwoner:     { naam: 'Inwoner of bedrijf', type: 'kanaal', controle: 'geen',
                   wat: 'Wil een zaak inzien of er iets aan toevoegen.' },
    teamreg:     { naam: 'Team Registratie', type: 'mens', controle: 'geen',
                   wat: 'Opent en sorteert alle post en e-mail. Kijkt per stuk: hoort het bij een zaaktype dat is aangesloten op het zaaksysteem?' },
    behandelaar: { naam: 'Behandelaar', type: 'mens', controle: 'geen',
                   wat: 'Rondt een stap af of heeft stukken nodig, en stuurt de inwoner bericht.' },
    brief:       { naam: 'Brief per post', type: 'kanaal', controle: 'geen',
                   wat: 'Zaaktypen die niet zijn aangesloten, krijgen nog een brief vanuit het afhandelsysteem.' },

    // ---- de wissel ----
    aangesloten: { naam: 'Zaaktype aangesloten?', type: 'wissel', controle: 'geen',
                   wat: 'Is een zaaktype aangesloten op het zaaksysteem, dan verhuizen de gegevens van dat zaaktype van de database van het afhandelsysteem naar de database van Rx.Enterprise. Daarmee verandert de hele postroute.',
                   wissel: [
                       ['Ja, aangesloten', 'Post komt binnen via Dyanix in de werkvoorraad van Rx.Enterprise. Post naar de inwoner gaat als notificatie per e-mail; de stukken staan op de PIP.'],
                       ['Nee, niet aangesloten', 'Post komt binnen via Kofax in de werkvoorraad van Corsa. Post naar de inwoner gaat als brief.'],
                       ['Burgerzaken', KETEN_AANGESLOTEN_BZ + ' producten zijn verhuisd van Centric BZ naar Rx.Enterprise (lijst: zie Ketenafstemming). Niet de balieprocessen, zoals verhuizen aan de balie: daar wordt de zaak direct gesloten en komen de documenten pas later. Dat is nu nog te ingewikkeld.']
                   ] },

    // ---- systemen ----
    website:     { naam: 'Gemeentewestland.nl', leverancier: 'Gemeente Westland', type: 'systeem', controle: 'auto',
                   url: 'https://www.gemeentewestland.nl/',
                   wat: 'Startpunt voor een aanvraag. Hier staan de links naar de formulieren.',
                   check: { vraag: 'Opent de website?', test: 'Open gemeentewestland.nl op je telefoon.',
                            oorzaken: ['Storing bij de hosting van de website.', 'Certificaat verlopen: de browser geeft een waarschuwing.'] } },
    digid:       { naam: 'DigiD', leverancier: 'Logius', type: 'systeem', controle: 'auto',
                   url: 'https://www.digid.nl/',
                   testUrl: 'https://preprod1.digid.nl/inloggen',
                   wat: 'Inloggen voor inwoners, bij formulieren en op de PIP. In de testomgeving is dat de test-DigiD van Logius (preproductie).',
                   check: { vraag: 'Kun je inloggen met DigiD?', test: 'Log in bij een formulier of de PIP met een test-DigiD.',
                            oorzaken: ['Landelijke storing bij Logius (kijk op logius.nl bij storingen).', 'Certificaat of instelling van onze aansluiting bij Logius is verlopen of gewijzigd.'] } },
    brp:         { naam: 'BRP', leverancier: 'RvIG', type: 'systeem', controle: 'check',
                   wat: 'Basisregistratie Personen. Na inloggen worden eerst hier de gegevens van de inwoner opgevraagd. Elke dag gaat een kopie naar DDS.',
                   check: { vraag: 'Worden naam en adres ingevuld na inloggen?', test: 'Start een formulier met een test-DigiD en kijk of de persoonsgegevens al zijn ingevuld.',
                            oorzaken: ['De BRP geeft geen antwoord: dan hoort GBA-V het over te nemen. Kijk ook bij GBA-V.', 'Onze aansluiting op de BRP werkt niet: certificaat of adres (endpoint) gewijzigd.'] } },
    gbav:        { naam: 'GBA-V', leverancier: 'RvIG', type: 'systeem', controle: 'check',
                   wat: 'Terugval: geeft de BRP geen antwoord, dan worden de gegevens bij GBA-V opgevraagd.',
                   check: { vraag: 'Komen de gegevens toch als de BRP niet antwoordt?', test: 'Alleen te zien bij een storing van de BRP: worden naam en adres dan toch ingevuld?',
                            oorzaken: ['Storing bij RvIG.', 'Certificaat of aansluiting op GBA-V verlopen.'] } },
    dds:         { naam: 'DDS', leverancier: 'Centric', type: 'systeem', controle: 'check',
                   wat: 'Krijgt elke dag de BRP-gegevens en voedt daarmee Centric Burgerzaken, Suite4SD, Rx.Enterprise en SIMform. Die systemen zijn dus afhankelijk van DDS.',
                   extra: 'Testomgeving: Centric Burgerzaken-test levert gegevens aan de BRP en dus aan DDS. Staat de koppeling test-DDS aan en gooi je de familie Duck weg in Burgerzaken-test, dan maakt DDS alle gekoppelde testdatabases leeg waar de Ducks in staan. Staat de koppeling uit, dan blijven de andere testsystemen onaangeroerd. Check dus eerst of de koppeling aan of uit staat.',
                   check: { vraag: 'Is DDS vannacht bijgewerkt?', test: 'Zoek een wijziging van gisteren uit de BRP (bijvoorbeeld een verhuizing) op in Centric BZ of Suite4SD. Staat het nieuwe adres er?',
                            oorzaken: ['De dagelijkse update vanuit de BRP is mislukt.', 'De koppeling van DDS naar dit ene systeem staat uit of werkt niet.'] } },
    simform:     { naam: 'SIMform', leverancier: 'SIMgroep', type: 'systeem', controle: 'auto',
                   url: 'https://loket.gemeentewestland.nl/',
                   testUrl: 'https://preproductie.gemeentewestland.nl/',
                   wat: 'Formulieren op het e-loket. De aanvraag gaat direct naar Rx.Enterprise. Gebruikt BRP-gegevens via DDS.',
                   check: { vraag: 'Kun je een formulier invullen en versturen?', test: 'Vul een testformulier in op het e-loket (acceptatie) en verstuur het.',
                            oorzaken: ['Storing bij SIMgroep.', 'Het formulier wordt niet afgeleverd bij Rx.Enterprise: certificaat of adres (endpoint) van de koppeling.'] } },
    ediensten:   { naam: 'Centric eDiensten', leverancier: 'Centric', type: 'systeem', controle: 'auto',
                   url: 'https://edienstenburgerzaken.gemeentewestland.nl/Uittreksel/Login/',
                   wat: 'Formulieren voor Burgerzaken, zoals een uittreksel of verhuizing.',
                   check: { vraag: 'Kun je een aanvraag doen in eDiensten?', test: 'Start een testaanvraag, bijvoorbeeld een uittreksel, en verstuur die.',
                            oorzaken: ['Storing bij Centric.', 'Inloggen of persoonsgegevens lukken niet: kijk bij DigiD en BRP.'] } },
    centricbz:   { naam: 'Centric Burgerzaken', leverancier: 'Centric', type: 'systeem', controle: 'check',
                   wat: 'Afhandelsysteem voor Burgerzaken. Gebruikt BRP-gegevens via DDS. Aangesloten producten staan ook in Rx.Enterprise; balieprocessen blijven alleen hier.',
                   check: { vraag: 'Komt de aanvraag uit eDiensten binnen?', test: 'Zoek de testaanvraag op in Centric BZ.',
                            oorzaken: ['De Centric Cloud Adapter (tussenstation in eigen netwerk) geeft niets door.', 'Centric BZ zelf is niet bereikbaar.'] } },
    rxe:         { naam: 'Rx.Enterprise', leverancier: 'Roxit', type: 'systeem', controle: 'check',
                   wat: 'Het zaaksysteem. Zaken en documenten van aangesloten zaaktypen staan hier, met de werkvoorraden BZ en SD. Rx.Front en de PIP lezen uit dezelfde database. Gebruikt BRP-gegevens via DDS.',
                   check: { vraag: 'Staat de testzaak erin met de juiste status?', test: 'Zoek de testzaak op in Rx.Enterprise.',
                            oorzaken: ['De koppeling met het afhandelsysteem werkt niet (ZS-DMS/StUF): certificaat of adres (endpoint).', 'Rx.Enterprise zelf is niet bereikbaar.'] } },
    suite4sd:    { naam: 'Suite4SD', leverancier: 'Centric', type: 'systeem', controle: 'check',
                   wat: 'Afhandelsysteem voor het sociaal domein. Gebruikt BRP-gegevens via DDS.',
                   check: { vraag: 'Komt de zaak aan in Suite4SD, en gaat de status terug?', test: 'Zoek de testzaak op in Suite4SD, zet een status en kijk of die in Rx.Enterprise verschijnt.',
                            oorzaken: ['De koppeling Rx.Enterprise – Suite4SD werkt niet: certificaat of adres (endpoint).', 'Het zaaktype is niet goed ingericht in Suite4SD.'] } },
    dyanix:      { naam: 'Dyanix', leverancier: 'Dyanix', type: 'scanner', controle: 'check',
                   wat: 'Scanner voor post bij aangesloten zaaktypen. De scan komt in de werkvoorraad van Rx.Enterprise.',
                   check: { vraag: 'Komt een scan in de werkvoorraad van Rx.Enterprise?', test: 'Scan een testdocument en kijk in de werkvoorraad BZ of SD.',
                            oorzaken: ['De scanner of de Dyanix-software geeft een fout.', 'Dyanix levert niet af bij Rx.Enterprise (koppeling).'] } },
    kofax:       { naam: 'Kofax', leverancier: 'Kofax (nu Tungsten Automation)', type: 'scanner', controle: 'check',
                   wat: 'Scanner voor post bij zaaktypen die niet zijn aangesloten. De scan gaat naar Corsa.',
                   check: { vraag: 'Komt een scan in de werkvoorraad van Corsa?', test: 'Scan een testdocument en kijk in de werkvoorraad in Corsa.',
                            oorzaken: ['De scanner of de Kofax-software geeft een fout.', 'Kofax levert niet af bij Corsa (koppeling).'] } },
    corsa:       { naam: 'Corsa', leverancier: 'BCT', type: 'systeem', controle: 'check',
                   wat: 'Documentsysteem met de werkvoorraden BZ en SD voor zaaktypen die niet zijn aangesloten.',
                   check: { vraag: 'Is de werkvoorraad in Corsa te openen?', test: 'Open de werkvoorraad BZ of SD in Corsa.',
                            oorzaken: ['Corsa is niet bereikbaar.', 'Geen rechten op de werkvoorraad.'] } },
    rxfront:     { naam: 'Rx.Front', leverancier: 'Roxit', type: 'systeem', controle: 'check',
                   wat: 'Integraal klantbeeld voor het KCC: alle zaken van een adres op één scherm. Leest uit de database van Rx.Enterprise, net als de PIP.',
                   check: { vraag: 'Zie je de zaken van een adres?', test: 'Zoek een bekend testadres op (postcode en huisnummer).',
                            oorzaken: ['Rx.Enterprise is niet bereikbaar: Rx.Front haalt alles daaruit.', 'Rx.Front zelf geeft een fout.'] } },
    enableu:     { naam: 'Enable-U', leverancier: 'Enable-U', type: 'koppeling', controle: 'check',
                   wat: 'Doorgeefluik tussen Rx.Enterprise en de PIP. Per zaaktype en documenttype is ingesteld wat de inwoner mag zien.',
                   check: { vraag: 'Komt de testzaak op de PIP?', test: 'Open de testzaak op de PIP en kijk of status en documenten kloppen.',
                            oorzaken: ['Certificaat of adres (endpoint) tussen Rx.Enterprise en Enable-U.', 'Zaaktype of documenttype niet ingericht: niks ingericht is niks zichtbaar. Dan is het een instelling, geen storing.'] } },
    pip:         { naam: 'Centrale PIP', leverancier: 'SIMgroep', type: 'systeem', controle: 'check',
                   testBrowser: 'https://mijn.gemeentewestland.simgroep-acceptatie.nl/',
                   wat: 'Persoonlijke Internet Pagina: de inwoner ziet de eigen zaken en kan stukken toevoegen. Leest uit dezelfde database als Rx.Front.',
                   check: { vraag: 'Kun je inloggen op de PIP en een stuk toevoegen?', test: 'Log in met een test-DigiD, open de testzaak en upload een testdocument.',
                            oorzaken: ['Inloggen lukt niet: kijk bij DigiD.', 'Zaak of upload komt niet door: kijk bij Enable-U.'] } },
    mail:        { naam: 'Notificatie per e-mail', leverancier: 'Rx.Enterprise', type: 'systeem', controle: 'check',
                   wat: 'Bij aangesloten zaaktypen krijgt de inwoner geen brief meer, maar een e-mail dat er iets klaarstaat op de PIP.',
                   check: { vraag: 'Komt de notificatie aan?', test: 'Geef de testzaak een nieuwe status en kijk in de testmailbox.',
                            oorzaken: ['Notificatie niet ingericht voor dit zaaktype.', 'Mail wordt niet verstuurd of komt in de spam.'] } }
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
            { s: 'digid', r: 1, t: 0, sub: 'inloggen' },
            { s: 'brp', r: 2, t: 0, sub: 'persoonsgegevens ophalen' },
            { s: 'gbav', r: 3, t: 2, sub: 'als de BRP geen antwoord geeft' },
            { s: 'simform', r: 4, t: 0 },
            { s: 'ediensten', r: 5, t: 1 },
            { s: 'centricbz', r: 6, t: 1 },
            { s: 'aangesloten', r: 7, t: 1, sub: KETEN_AANGESLOTEN_BZ + ' producten ja · balieprocessen nee' },
            { s: 'rxe', r: 8, t: 0 },
            { s: 'suite4sd', r: 9, t: 0 }
        ],
        verbindingen: [['website','digid'],['digid','brp'],['brp','gbav'],['brp','simform'],['brp','ediensten'],
            ['simform','rxe'],['ediensten','centricbz'],['centricbz','aangesloten'],['aangesloten','rxe'],['rxe','suite4sd']],
        ritten: [
            { naam: 'Uittreksel BRP', stops: [
                ['website', 'Een inwoner zoekt op de website hoe je een uittreksel aanvraagt.'],
                ['digid', 'De inwoner logt in met DigiD.'],
                ['brp', 'Naam en adres worden opgehaald uit de BRP en alvast ingevuld.'],
                ['ediensten', 'De inwoner vult het formulier in Centric eDiensten in.'],
                ['centricbz', 'De aanvraag komt binnen in Centric Burgerzaken.'],
                ['aangesloten', 'Uittreksel BRP is een aangesloten product: ja.'],
                ['rxe', 'De zaak staat ook in Rx.Enterprise. Zo zien het KCC en de PIP hem.']
            ] },
            { naam: 'Aanvraag GPK', stops: [
                ['website', 'Een inwoner wil een gehandicaptenparkeerkaart.'],
                ['digid', 'De inwoner logt in met DigiD.'],
                ['brp', 'Naam en adres worden uit de BRP gehaald.'],
                ['simform', 'De inwoner vult het formulier in SIMform in.'],
                ['rxe', 'SIMform levert de aanvraag af. Rx.Enterprise maakt er een zaak van.'],
                ['suite4sd', 'De behandelaar pakt de zaak op in Suite4SD.']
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

// Testomgeving: wat je nodig hebt om de keten na te lopen. Geen wachtwoorden in deze openbare site.
const KETEN_TESTINFO = {
    formulieren: [
        ['Wmo-melding (DigiD)', 'https://preproductie.gemeentewestland.nl/form/wmo-melding-digid/informatie-vooraf-0'],
        ['IP-klacht', 'https://preproductie.gemeentewestland.nl/form/ip-klacht/uw-gegevens-1-1']
    ],
    digid: ['Test-DigiD van Logius (preproductie)', 'https://preprod1.digid.nl/inloggen'],
    pip: ['Mijn Westland test (PIP)', 'https://mijn.gemeentewestland.simgroep-acceptatie.nl/'],
    personen: 'Testpersonen van de familie Duck. Een testformulier stuurt je eerst naar de test-DigiD van Logius; log daar in met gebruikersnaam DonaldDuck. Wachtwoord: opvragen bij Bob.',
    bevindingen: [
        ['2026-11-26', 'Inloggen met test-DigiD op het preproductie-formulier werkt.'],
        ['2026-11-26', 'eDiensten-test: Donald Duck heeft geen gegevens, Katrien Duck wel. Op de PIP-test werkt Donald Duck wel.']
    ]
};

if (typeof module !== 'undefined') module.exports = { KETEN_STATIONS, KETEN_LIJNEN, KETEN_AANGESLOTEN_BZ, KETEN_TESTINFO };
