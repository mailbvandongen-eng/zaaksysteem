// Ketenkaart: stations, lijnen en ritten van de treinbaan (keten.html).
// Ook gebruikt door tools/keten-check.mjs (welke openbare adressen worden gecontroleerd).
//
// controle:
//   'auto'      → GitHub Action controleert het openbare adres (url) elk kwartier
//   'intern'    → alleen te meten binnen het netwerk van de gemeente (zie docs/meetpunt-ict.md)
//   'handmatig' → alleen via data/storingen.json
//   'geen'      → geen lampje (mensen en kanalen)

const KETEN_STATIONS = {
    inwoner:     { naam: 'Inwoner of bedrijf', type: 'kanaal', controle: 'geen',
                   wat: 'Doet een aanvraag, stuurt een brief of komt langs.' },
    website:     { naam: 'Website gemeente', leverancier: 'Gemeente Westland', type: 'systeem', controle: 'auto',
                   url: 'https://www.gemeentewestland.nl/',
                   wat: 'Startpunt. Hier vindt de inwoner het juiste formulier.' },
    simform:     { naam: 'SIMform', leverancier: 'SIMgroep', type: 'systeem', controle: 'auto',
                   url: 'https://loket.gemeentewestland.nl/',
                   wat: 'Formulieren op het e-loket. Na inloggen gaat de aanvraag direct naar Rx.Enterprise.' },
    digid:       { naam: 'DigiD', leverancier: 'Logius', type: 'systeem', controle: 'auto',
                   url: 'https://www.digid.nl/',
                   wat: 'Inloggen voor inwoners. Zonder DigiD kan niemand een digitale aanvraag doen.' },
    eherkenning: { naam: 'eHerkenning', leverancier: 'Logius (stelsel)', type: 'systeem', controle: 'auto',
                   url: 'https://www.eherkenning.nl/',
                   wat: 'Inloggen voor bedrijven.' },
    ediensten:   { naam: 'eDiensten Burgerzaken', leverancier: 'Centric', type: 'systeem', controle: 'auto',
                   url: 'https://edienstenburgerzaken.gemeentewestland.nl/Uittreksel/Login/',
                   wat: 'Standaardformulieren van Centric voor Burgerzaken, zoals een uittreksel of verhuizing.' },
    dds:         { naam: 'DDS', leverancier: 'Centric', type: 'systeem', controle: 'intern', teBevestigen: true,
                   wat: 'Onderdeel van Centric in de digitale route van Burgerzaken.' },
    cloudadapter:{ naam: 'Centric Cloud Adapter', leverancier: 'Centric', type: 'koppeling', controle: 'intern',
                   wat: 'Tussenstation in het eigen netwerk. Ontvangt aanvragen van eDiensten, maakt de zaak aan in Centric Burgerzaken en vraagt een zaaknummer bij Rx.Enterprise.' },
    centricbz:   { naam: 'Centric Burgerzaken', leverancier: 'Centric', type: 'systeem', controle: 'intern',
                   wat: 'Afhandelsysteem voor paspoorten, rijbewijzen, uittreksels en de burgerlijke stand.' },
    zsdms:       { naam: 'ZS-DMS / StUF-ZKN', leverancier: 'Standaard', type: 'koppeling', controle: 'intern',
                   wat: 'Standaardkoppeling tussen afhandelsystemen en Rx.Enterprise. Zaken, statussen en documenten gaan hierover. Een verlopen certificaat of een gewijzigd adres (endpoint) zet deze koppeling stil.' },
    rxe:         { naam: 'Rx.Enterprise', leverancier: 'Roxit', type: 'systeem', controle: 'intern',
                   wat: 'Het zaaksysteem en documentenmagazijn. Hier staan alle zaken, met de werkvoorraden van Team Registratie en behandelaars.' },
    suite4sd:    { naam: 'Suite4Sociaal Domein', leverancier: 'Centric', type: 'systeem', controle: 'intern',
                   wat: 'Afhandelsysteem voor WMO, GPK, jeugd en inburgering.' },
    enableu:     { naam: 'Enable-U', leverancier: 'Enable-U', type: 'koppeling', controle: 'intern',
                   wat: 'API-gateway (doorgeefluik) naar de PIP. Per zaaktype en documenttype is ingesteld wat de inwoner mag zien.' },
    pip:         { naam: 'PIP', leverancier: 'SIMgroep', type: 'systeem', controle: 'handmatig',
                   wat: 'Persoonlijke Internet Pagina. Hier volgt de inwoner de eigen aanvraag en kan stukken uploaden.' },
    telefoon:    { naam: 'Telefoon KCC', type: 'kanaal', controle: 'geen',
                   wat: 'De inwoner belt met een vraag over een aanvraag.' },
    rxfront:     { naam: 'Rx.Front', leverancier: 'Roxit', type: 'systeem', controle: 'intern',
                   wat: 'Klantbeeld voor het KCC: alle zaken van een adres op één scherm, met status en behandelaar.' },
    afspraak:    { naam: 'Afspraak maken', leverancier: 'Gemeente Westland', type: 'systeem', controle: 'auto',
                   url: 'https://afspraak.gemeentewestland.nl/',
                   wat: 'Online een afspraak maken voor de balie.' },
    balie:       { naam: 'Balie', type: 'kanaal', controle: 'geen',
                   wat: 'De inwoner geeft een stuk papier af of tekent een aanvraag.' },
    post:        { naam: 'Post', type: 'kanaal', controle: 'geen',
                   wat: 'Brieven die per post binnenkomen.' },
    bzscanner:   { naam: 'Scanner balie Burgerzaken', type: 'scanner', controle: 'handmatig',
                   wat: 'Scant getekende aanvragen aan de balie. De scan komt in een map; de behandelaar voegt hem toe aan het dossier.' },
    postkamer:   { naam: 'Postkamer Team Registratie', type: 'mens', controle: 'geen',
                   wat: 'Opent en sorteert alle post. De vraag is steeds: hoort dit stuk bij een zaaktype dat al in Rx.Enterprise staat?' },
    dyanix:      { naam: 'Dyanix Scansuite', leverancier: 'Dyanix', type: 'scanner', controle: 'handmatig',
                   wat: 'Scant stukken voor zaken in Rx.Enterprise. De scan komt in de werkvoorraad van Team Registratie.' },
    kofax:       { naam: 'Kofax', leverancier: 'Kofax (nu Tungsten Automation)', type: 'scanner', controle: 'handmatig',
                   wat: 'Scant post die niet bij een zaaktype in Rx.Enterprise hoort, en e-mailformulieren die nog niet zijn omgezet. De scan gaat naar Corsa.' },
    corsa:       { naam: 'Corsa', leverancier: 'BCT', type: 'systeem', controle: 'intern',
                   wat: 'Documentmanagementsysteem voor alles wat (nog) niet zaakgericht werkt.' }
};

// Elke lijn: knopen met rij (r) en spoor (t), verbindingen [van, naar] en ritten.
// Een station kan op meer lijnen liggen (overstap); het lampje is overal hetzelfde.
const KETEN_LIJNEN = [
    {
        id: 'sd', naam: 'Sociaal domein', kleur: '#1565C0',
        knopen: [
            { s: 'inwoner', r: 0, t: 0 },
            { s: 'website', r: 1, t: 0 },
            { s: 'simform', r: 2, t: 0, sub: 'formulier' },
            { s: 'digid', r: 3, t: 0 },
            { s: 'eherkenning', r: 4, t: 1 },
            { s: 'rxe', r: 5, t: 0, sub: 'zaak aangemaakt' },
            { s: 'zsdms', r: 6, t: 0 },
            { s: 'suite4sd', r: 7, t: 0, sub: 'behandeling' },
            { s: 'enableu', r: 8, t: 1 },
            { s: 'pip', r: 9, t: 1, sub: 'inwoner volgt de zaak' }
        ],
        verbindingen: [['inwoner','website'],['website','simform'],['simform','digid'],['simform','eherkenning'],
            ['digid','rxe'],['eherkenning','rxe'],['rxe','zsdms'],['zsdms','suite4sd'],['rxe','enableu'],['enableu','pip']],
        ritten: [{
            naam: 'Aanvraag GPK',
            stops: [
                ['inwoner', 'Een inwoner wil een gehandicaptenparkeerkaart.'],
                ['website', 'Op de website staat de link naar het formulier.'],
                ['simform', 'Het formulier opent in SIMform.'],
                ['digid', 'De inwoner logt in met DigiD.'],
                ['rxe', 'SIMform levert de aanvraag af. Rx.Enterprise maakt er een zaak van.'],
                ['zsdms', 'De zaak gaat via ZS-DMS naar Suite4SD.'],
                ['suite4sd', 'De behandelaar pakt de zaak op in Suite4SD.'],
                ['enableu', 'Suite4SD meldt de status terug aan Rx.Enterprise. Die geeft hem via Enable-U door.'],
                ['pip', 'De inwoner ziet op de PIP hoe het met de aanvraag staat.']
            ]
        }]
    },
    {
        id: 'bz', naam: 'Burgerzaken', kleur: '#7B1FA2',
        knopen: [
            { s: 'inwoner', r: 0, t: 0 },
            { s: 'website', r: 1, t: 0 },
            { s: 'ediensten', r: 2, t: 0, sub: 'formulier' },
            { s: 'digid', r: 3, t: 0 },
            { s: 'dds', r: 4, t: 0 },
            { s: 'cloudadapter', r: 5, t: 0 },
            { s: 'centricbz', r: 6, t: 0, sub: 'behandeling' },
            { s: 'zsdms', r: 7, t: 0 },
            { s: 'rxe', r: 8, t: 0 },
            { s: 'enableu', r: 9, t: 0 },
            { s: 'pip', r: 10, t: 0 }
        ],
        verbindingen: [['inwoner','website'],['website','ediensten'],['ediensten','digid'],['digid','dds'],['dds','cloudadapter'],
            ['cloudadapter','centricbz'],['centricbz','zsdms'],['zsdms','rxe'],['rxe','enableu'],['enableu','pip']],
        ritten: [{
            naam: 'Uittreksel aanvragen',
            stops: [
                ['inwoner', 'Een inwoner heeft een uittreksel nodig.'],
                ['website', 'Op de website staat de link naar eDiensten.'],
                ['ediensten', 'Het formulier opent in eDiensten Burgerzaken.'],
                ['digid', 'De inwoner logt in met DigiD.'],
                ['dds', 'De aanvraag gaat door DDS van Centric.'],
                ['cloudadapter', 'De Cloud Adapter maakt de zaak aan en vraagt een zaaknummer bij Rx.Enterprise.'],
                ['centricbz', 'De medewerker handelt de aanvraag af in Centric Burgerzaken.'],
                ['zsdms', 'Status en documenten gaan via ZS-DMS naar Rx.Enterprise.'],
                ['rxe', 'De zaak staat compleet in Rx.Enterprise.'],
                ['enableu', 'Enable-U geeft door wat de inwoner mag zien.'],
                ['pip', 'De inwoner ziet de zaak op de PIP.']
            ]
        }]
    },
    {
        id: 'papier', naam: 'Papier', kleur: '#6D4C41',
        knopen: [
            { s: 'afspraak', r: 0, t: 0 },
            { s: 'balie', r: 1, t: 0 },
            { s: 'bzscanner', r: 2, t: 2 },
            { s: 'centricbz', r: 3, t: 2, sub: 'behandelaar voegt toe aan dossier' },
            { s: 'post', r: 4, t: 1 },
            { s: 'postkamer', r: 5, t: 0, sub: 'zaaktype in Rx.Enterprise?' },
            { s: 'dyanix', r: 6, t: 0, sub: 'ja' },
            { s: 'rxe', r: 7, t: 0, sub: 'werkvoorraad Team Registratie → behandelaar' },
            { s: 'kofax', r: 8, t: 1, sub: 'nee' },
            { s: 'corsa', r: 9, t: 1, sub: 'werkvoorraad → behandelaar' }
        ],
        verbindingen: [['afspraak','balie'],['balie','bzscanner'],['bzscanner','centricbz'],['balie','postkamer'],['post','postkamer'],
            ['postkamer','dyanix'],['dyanix','rxe'],['postkamer','kofax'],['kofax','corsa']],
        ritten: [
            {
                naam: 'Brief bij een lopende zaak',
                stops: [
                    ['post', 'Een inwoner stuurt per post een stuk na voor de GPK-aanvraag.'],
                    ['postkamer', 'Team Registratie opent de brief. GPK staat in Rx.Enterprise, dus: ja.'],
                    ['dyanix', 'De brief gaat door de Dyanix-scanner.'],
                    ['rxe', 'De scan komt in de werkvoorraad van Team Registratie. Zij koppelen hem aan de zaak en zetten hem door naar de behandelaar.']
                ]
            },
            {
                naam: 'Brief buiten het zaaksysteem',
                stops: [
                    ['balie', 'Een inwoner geeft een brief af aan de balie. Die hoort bij een proces dat nog niet zaakgericht werkt.'],
                    ['postkamer', 'De balie geeft de brief aan Team Registratie. Het zaaktype staat niet in Rx.Enterprise, dus: nee.'],
                    ['kofax', 'De brief gaat door de Kofax-scanner.'],
                    ['corsa', 'De scan komt in de werkvoorraad in Corsa. De behandelaar pakt hem daar op.']
                ]
            },
            {
                naam: 'Getekende aanvraag aan de balie',
                stops: [
                    ['afspraak', 'De inwoner maakt online een afspraak, bijvoorbeeld voor een paspoort.'],
                    ['balie', 'Aan de balie tekent de inwoner de aanvraag.'],
                    ['bzscanner', 'De medewerker scant het getekende formulier. De scan komt in een map.'],
                    ['centricbz', 'De behandelaar voegt de scan toe aan het dossier in Centric Burgerzaken.']
                ]
            }
        ]
    },
    {
        id: 'kcc', naam: 'KCC', kleur: '#00838F',
        knopen: [
            { s: 'telefoon', r: 0, t: 0 },
            { s: 'rxfront', r: 1, t: 0, sub: 'klantbeeld' },
            { s: 'rxe', r: 2, t: 0 }
        ],
        verbindingen: [['telefoon','rxfront'],['rxfront','rxe']],
        ritten: [{
            naam: 'Inwoner belt over de status',
            stops: [
                ['telefoon', 'Een inwoner belt: hoe staat het met mijn aanvraag?'],
                ['rxfront', 'De KCC-medewerker zoekt op postcode en huisnummer in Rx.Front.'],
                ['rxe', 'Rx.Front haalt de zaken, de status en de behandelaar uit Rx.Enterprise.']
            ]
        }]
    }
];

if (typeof module !== 'undefined') module.exports = { KETEN_STATIONS, KETEN_LIJNEN };
