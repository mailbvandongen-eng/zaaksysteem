// Wat is er nieuw. Getoond via de versieknop onderin (js/site.js).
// Bij elke wijziging: nieuwe entry bovenaan, met versie (semver: reparatie = laatste cijfer, nieuwe functie = middelste)
// en VERSIE in js/site.js + versie.json gelijk ophogen (tools/versie.mjs doet dat in één keer).

const changelog = [
    {
        versie: "4.1.0",
        datum: "2026-12-09",
        wijzigingen: [
            "Ketens en pagina's kloppen nu met de praktijk (opmerkingen Functioneel Beheer):",
            "Nagestuurde stukken voor aangesloten zaaktypen gaan met de hand per mail naar zaaksysteem@; er zijn nog geen vaste afspraken over het doorzetten",
            "Uploaden via de PIP staat niet aan; de inwoner ziet de status en soms documenten (sociaal domein: na afsluiten)",
            "Geen automatische notificaties: het blijft meestal een brief"
        ]
    },
    {
        versie: "4.0.4",
        datum: "2026-12-09",
        wijzigingen: ["Stratech wordt in de toekomst aangesloten. Voor JVS en Begraven is dat nog onzeker"]
    },
    {
        versie: "4.0.3",
        datum: "2026-12-09",
        wijzigingen: ["Het stappenplan is een voorbeeld, geen vaste werkwijze. Waar het om gaat: vergeet niemand in de keten"]
    },
    {
        versie: "4.0.2",
        datum: "2026-12-09",
        wijzigingen: ["Pagina Wat verandert er weggehaald"]
    },
    {
        versie: "4.0.1",
        datum: "2026-12-09",
        wijzigingen: ["Behandelaar: voor de meeste behandelaars verandert er niets; alleen werkverdelers werken tijdelijk in Rx.Enterprise én Corsa"]
    },
    {
        versie: "4.0.0",
        datum: "2026-12-09",
        wijzigingen: [
            "Compacter: minder tekst, alleen het nodige",
            "Beheer staat achteraan, met de ketens en de certificaten"
        ]
    },
    {
        versie: "3.0.3",
        datum: "2026-12-09",
        wijzigingen: ["Lijn Aanvragen klopt nu: twee routes, Burgerzaken via eDiensten en Centric Burgerzaken, sociaal domein via SIMform. Allebei naar Rx.Enterprise, de PIP en Rx.Front"]
    },
    {
        versie: "3.0.2",
        datum: "2026-12-09",
        wijzigingen: ["Kortere teksten bovenaan de pagina's"]
    },
    {
        versie: "3.0.1",
        datum: "2026-12-09",
        wijzigingen: [
            "Pagina Beheer en keyusers kort en eenvoudig gemaakt, zonder technische uitleg",
            "Minder vaktaal bij certificaten en koppelingen"
        ]
    },
    {
        versie: "3.0.0",
        datum: "2026-12-09",
        wijzigingen: [
            "Terug naar het doel: inzicht in de keten voor gebruikers en beheerders",
            "Nieuw: Architectuur, met de ketenkaart en een overzicht van certificaten en koppelingen",
            "Certificaten van productie en testomgeving worden elk kwartier gemeten; de kortst geldige staan bovenaan",
            "Per station op de kaart: de koppelingen en waar het mis kan gaan",
            "Weggehaald: testritten, nalopen, het dashboard en de storingswijzer"
        ]
    },
    {
        versie: "2.4.0",
        datum: "2026-12-09",
        wijzigingen: [
            "Ketentest: nieuwe testrit Wmo-melding via preproductie. De trein is je testzaak: bij Ja rijdt hij door, bij Nee stopt hij en zie je de oorzaak",
            "Elke stap heeft een concrete opdracht, met de link naar het testformulier of de PIP-test",
            "Wat je in de testrit invult, telt ook mee op het dashboard bij Test"
        ]
    },
    {
        versie: "2.3.1",
        datum: "2026-12-08",
        wijzigingen: [
            "Testomgeving: de test-DigiD van Logius staat erbij, en wordt elk kwartier gemeten (ook het certificaat)"
        ]
    },
    {
        versie: "2.3.0",
        datum: "2026-12-08",
        wijzigingen: [
            "Nieuw dashboard: productie en test naast elkaar, per station een lampje",
            "De ketentest gaat nu alleen over de testomgeving, met de testformulieren, de PIP-test en de testpersonen erbij",
            "Binnen het netwerk van Westland controleert je eigen browser of de PIP-testomgeving bereikbaar is",
            "Nieuw: Storing zoeken. Begin bij wat je ziet en loop de stations in volgorde na",
            "Nieuw: Wat verandert er als een proces wordt aangesloten, als afvinklijst",
            "Op de lijn Aanvullen staan nu ook de balie en het nasturen via de PIP"
        ]
    },
    {
        versie: "2.2.0",
        datum: "2026-12-08",
        wijzigingen: [
            "Nieuwe startpagina met een korte inleiding, de stand van zaken en de keten in vier vragen",
            "De spoorbaan heet nu Ketentest en staat achteraan: een checklist om de keten na te lopen bij het testen",
            "Balieprocessen: de route van nagezonden post wordt nog uitgezocht"
        ]
    },
    {
        versie: "2.1.1",
        datum: "2026-12-08",
        wijzigingen: [
            "Team Registratie: bij balieprocessen staat geen postroute meer die nog niet is bevestigd"
        ]
    },
    {
        versie: "2.1.0",
        datum: "2026-12-08",
        wijzigingen: [
            "Nieuwe pagina Team Registratie: de route van een stuk, en een zoekhulp die laat zien of het via Dyanix of via Kofax gaat",
            "Aantal aangesloten Burgerzaken-producten op de spoorbaan gecorrigeerd naar 9"
        ]
    },
    {
        versie: "2.0.0",
        datum: "2026-12-08",
        wijzigingen: [
            "Nieuwe indeling met vier ingangen: Keten, Mijn rol, Aansluiten en Naslag. Op de telefoon staan ze onderin",
            "Zoeken op elke pagina: in de spoorbaan, systemen, zaaktypen, documenttypen, begrippen en alle teksten",
            "De spoorbaan is nu de startpagina",
            "Nieuwe pagina Beheer en keyusers: nalopen, storing melden en de testomgeving",
            "Nieuwe pagina's Zaaktypen (met filters en wat op de PIP zichtbaar is) en Begrippen",
            "Systemen en zaaktypen komen uit één bron, zodat ze overal hetzelfde zijn",
            "Donkere weergave op alle pagina's en een versienummer met dit overzicht"
        ]
    },
    {
        datum: "2026-12-08",
        wijzigingen: [
            "Keten opnieuw ingedeeld naar de vier vragen: aanvullen, vragen, aanvragen, inzien of toevoegen. Plus Antwoord (post naar de inwoner) en BRP-gegevens",
            "Nieuwe wissel: is het zaaktype aangesloten? Ja: Dyanix naar Rx.Enterprise en notificatie per e-mail. Nee: Kofax naar Corsa en een brief",
            "DDS als bron van BRP-gegevens voor Centric BZ, Suite4SD, Rx.Enterprise en SIMform, met uitleg over de testomgeving (familie Duck)",
            "Lampjes zijn nu een check: beheer en keyusers lopen een lijn na met Ja of Nee; bij Nee staan de mogelijke oorzaken erbij",
            "Nieuwe pagina Keten: de hele keten als spoorbaan met vier lijnen (Sociaal domein, Burgerzaken, Papier en KCC)",
            "Elk station heeft een lampje: groen werkt, oranje let op, rood storing, grijs niet gemeten",
            "DigiD, eHerkenning, e-loket (SIMform), eDiensten, website en afspraken worden elk kwartier gecontroleerd, ook op certificaten die bijna verlopen",
            "Na een storing wordt het spoor erachter gestremd getoond, zodat je ziet welke stations er last van hebben",
            "Rijd mee: volg stap voor stap een aanvraag of een stuk papier door de keten (Dyanix-route, Kofax-route en balie)",
            "Nieuwe stations op de kaart: DDS, Centric Cloud Adapter, Dyanix, Kofax en Corsa",
            "Menu op de telefoon past nu op één regel en valt niet meer over de pagina"
        ]
    },
    {
        datum: "2026-04-23",
        wijzigingen: [
            "Ketenafstemming verduidelijkt met werkafspraken voor poststromen bij Postregistratie",
            "Stappenplan stap 5 uitgebreid met afstemming met Postregistratie",
            "Overdrachtsdocument terminologie aangepast naar Taakveld DIV (adviseur recordmanagement)",
            "Betalingsregeling gemeentebelasting verwijderd uit live zaaktypen"
        ]
    },
    {
        datum: "2026-03-13",
        wijzigingen: [
            "Stappenplan: stap ISO contact verwijderd"
        ]
    },
    {
        datum: "2026-03-10",
        wijzigingen: [
            "Kanaal E-mail toegevoegd aan het overzicht",
            "Post/Scan hernoemd naar Post",
            "gemeentewestland.nl hernoemd naar Website (Gemeente Westland)",
            "Behandelaar: Corsa vervangen door systemen"
        ]
    },
    {
        datum: "2026-02-11",
        wijzigingen: [
            "Feedback Lisha verwerkt",
            "Financiën Export en Subsidies verwijderd uit live zaaktypen (niet meer in gebruik)",
            "KCC zoekt nu op postcode + huisnummer (niet BSN)",
            "FB Zaaksysteem: regelt automatisering toegevoegd (notificaties, fasering)",
            "Notificaties genuanceerd (per zaaktype ingericht)",
            "Documenttypen filtering overzicht toegevoegd (Enable-U configuratie per zaaktype)"
        ]
    },
    {
        datum: "2026-02-05",
        wijzigingen: [
            "Overzicht live zaaktypen toegevoegd aan Ketenafstemming pagina"
        ]
    },
    {
        datum: "2026-02-04",
        wijzigingen: [
            "Schuldhulpverlening (Stratech Perspectief Cloud) toegevoegd aan de roadmap",
            "Stand van zaken met wijzigingsgeschiedenis toegevoegd aan de footer"
        ]
    },
    {
        datum: "2026-01-30",
        wijzigingen: [
            "Stappenplan voor omzetten formulieren naar zaaksysteem toegevoegd",
            "Word overdrachtsdocument sjabloon beschikbaar als download",
            "PIP pagina: credentials geblurred met notitie",
            "Intro sectie opgeschoond (iconen verwijderd, kop kleiner)",
            "Diverse tekstuele verbeteringen"
        ]
    },
    {
        datum: "2026-01-29",
        wijzigingen: [
            "Website gelanceerd",
            "Overzichtspagina met interactieve ketenvisualisatie",
            "Perspectief pagina's: Behandelaar, Aanvrager, KCC",
            "De 7 Vinkjes (Ketenafstemming) pagina",
            "PIP pagina met testomgeving informatie",
            "Systemen overzicht pagina",
            "Roadmap Optimalisatie Dienstverlening"
        ]
    }
];
