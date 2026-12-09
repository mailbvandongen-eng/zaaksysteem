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
    mailbox:     { naam: 'Mailbox zaaksysteem@', type: 'kanaal', controle: 'geen',
                   wat: 'Team Registratie mailt de scan hierheen; er komt een zaak Document inkomend.',
                   mis: ['Doorzetten gebeurt af en toe; geen vaste afspraken', 'De behandelaar krijgt geen melding'] },
    behandelaar: { naam: 'Behandelaar', type: 'mens', controle: 'geen',
                   wat: 'Rondt de zaak af en stuurt bericht.' },
    brief:       { naam: 'Brief', type: 'kanaal', controle: 'geen',
                   wat: 'De afdeling stuurt het besluit zoals altijd.' },
    aangesloten: { naam: 'Zaaktype aangesloten?', type: 'wissel', controle: 'geen',
                   wat: 'Aangesloten zaaktypen staan in Rx.Enterprise.',
                   wissel: [
                       ['Ja', 'Het stuk gaat met de hand per mail naar zaaksysteem@ en komt als Document inkomend in Rx.Enterprise.'],
                       ['Nee', 'Kofax → Corsa.'],
                       ['Burgerzaken', KETEN_AANGESLOTEN_BZ + ' producten aangesloten, balieprocessen niet.']
                   ] },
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
                   wat: 'De inwoner ziet de status, soms documenten.',
                   mis: ['Inloggen lukt niet: kijk bij DigiD', 'Niets te zien: kijk bij Enable-U', 'Sociaal domein: documenten pas na afsluiten'] },
    mail:        { naam: 'E-mail vanuit Rx.Enterprise', type: 'systeem', controle: 'check',
                   wat: 'De behandelaar mailt zelf, eventueel met een sjabloon.',
                   mis: ['Veel afdelingen werken niet in Rx.Enterprise', 'Er gaat niets automatisch'] }
};

// Lijnen: knopen met rij (r) en spoor (t), verbindingen [van, naar] en ritten.
const KETEN_LIJNEN = [
    {
        id: 'aanvullen', naam: 'Stukken nasturen', vraag: 'Ik stuur een stuk na', kleur: '#6D4C41',
        noot: 'Verschilt per afdeling, bijvoorbeeld de module aanvullende stukken bij Burgerzaken.',
        knopen: [
            { s: 'post', r: 0, t: 0 },
            { s: 'balie', r: 1, t: 1 },
            { s: 'teamreg', r: 2, t: 0, sub: 'postkamer' },
            { s: 'aangesloten', r: 3, t: 0 },
            { s: 'mailbox', r: 4, t: 0, sub: 'ja · met de hand' },
            { s: 'rxe', r: 5, t: 0, sub: 'zaak Document inkomend' },
            { s: 'kofax', r: 6, t: 1, sub: 'nee' },
            { s: 'corsa', r: 7, t: 1, sub: 'werkvoorraad BZ / SD' }
        ],
        verbindingen: [['post','teamreg'],['balie','teamreg'],['teamreg','aangesloten'],['aangesloten','mailbox'],['mailbox','rxe'],
            ['aangesloten','kofax'],['kofax','corsa']],
        strook: ['post', 'teamreg', 'aangesloten', 'mailbox', 'rxe']
    },
    {
        id: 'vragen', naam: 'Vragen', vraag: 'Ik wil iets vragen', kleur: '#00838F',
        knopen: [
            { s: 'telefoon', r: 0, t: 0 },
            { s: 'rxfront', r: 1, t: 0, sub: 'integraal klantbeeld' },
            { s: 'rxe', r: 2, t: 0, sub: 'zelfde database als de PIP' }
        ],
        verbindingen: [['telefoon','rxfront'],['rxfront','rxe']],
        strook: ['telefoon', 'rxfront', 'rxe']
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
        strook: ['website', 'ediensten', 'digid', 'centricbz', 'rxe', 'pip', 'rxfront']
    },
    {
        id: 'inzien', naam: 'Inzien', vraag: 'Ik wil zien hoe het staat', kleur: '#7B1FA2',
        knopen: [
            { s: 'inwoner', r: 0, t: 0 },
            { s: 'digid', r: 1, t: 0, sub: 'inloggen' },
            { s: 'pip', r: 2, t: 0, sub: 'status, soms documenten' },
            { s: 'enableu', r: 3, t: 0 },
            { s: 'rxe', r: 4, t: 0 }
        ],
        verbindingen: [['inwoner','digid'],['digid','pip'],['pip','enableu'],['enableu','rxe']],
        strook: ['inwoner', 'digid', 'pip', 'enableu', 'rxe']
    },
    {
        id: 'antwoord', naam: 'Antwoord', vraag: 'De gemeente stuurt bericht', kleur: '#827717',
        knopen: [
            { s: 'behandelaar', r: 0, t: 0 },
            { s: 'brief', r: 1, t: 0, sub: 'meestal' },
            { s: 'rxe', r: 2, t: 1, sub: 'alleen als de behandelaar zelf mailt' },
            { s: 'mail', r: 3, t: 1, sub: 'met de hand' }
        ],
        verbindingen: [['behandelaar','brief'],['behandelaar','rxe'],['rxe','mail']],
        strook: ['behandelaar', 'brief']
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
        strook: ['brp', 'dds', 'centricbz', 'suite4sd', 'rxe', 'simform']
    }
];

if (typeof module !== 'undefined') module.exports = { KETEN_STATIONS, KETEN_LIJNEN, KETEN_AANGESLOTEN_BZ };
