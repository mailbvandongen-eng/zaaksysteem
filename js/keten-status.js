// Ketenkaart: logica voor de lampjes. Werkt in de browser en in Node (tests en controle-script).

const KETEN_GRENS = {
    certLetOpDagen: 30,   // certificaat verloopt binnen 30 dagen → oranje
    traagMs: 5000,        // langer dan 5 seconden → oranje
    oudMinuten: 120,      // automatische meting ouder dan 2 uur → grijs
    checkUren: 24         // eigen check telt een dag
};

const NIVEAU_ERNST = { onbekend: 0, ok: 1, letop: 2, storing: 3 };

// Technische foutcodes in gewone taal (code blijft erachter staan voor beheer).
const FOUT_UITLEG = {
    ENOTFOUND: 'adres niet gevonden',
    EAI_AGAIN: 'adres niet gevonden',
    ECONNREFUSED: 'verbinding geweigerd',
    ECONNRESET: 'verbinding verbroken',
    ETIMEDOUT: 'geen antwoord',
    CERT_HAS_EXPIRED: 'verlopen',
    CERT_NOT_YET_VALID: 'nog niet geldig',
    ERR_TLS_CERT_ALTNAME_INVALID: 'hoort niet bij dit adres',
    DEPTH_ZERO_SELF_SIGNED_CERT: 'zelf ondertekend, niet vertrouwd',
    SELF_SIGNED_CERT_IN_CHAIN: 'niet vertrouwd',
    UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'keten van het certificaat onvolledig',
    UNABLE_TO_GET_ISSUER_CERT_LOCALLY: 'keten van het certificaat onvolledig'
};
function legUit(code) {
    const c = String(code);
    if (/^Hostname\/IP does not match/i.test(c)) return 'hoort niet bij dit adres (ERR_TLS_CERT_ALTNAME_INVALID)';
    return FOUT_UITLEG[c] ? FOUT_UITLEG[c] + ' (' + c + ')' : c;
}

// Eén meting (van tools/keten-check.mjs) omzetten naar een lampje.
// m = { fout?, http?, ms?, certDagen?, certFout? }
function beoordeelMeting(m) {
    if (!m) return { niveau: 'onbekend', melding: 'Geen meting' };
    if (m.certFout) return { niveau: 'storing', melding: 'Certificaat ' + legUit(m.certFout) };
    if (m.fout) return { niveau: 'storing', melding: 'Reageert niet: ' + legUit(m.fout) };
    if (typeof m.certDagen === 'number' && m.certDagen < 0) return { niveau: 'storing', melding: 'Certificaat is verlopen' };
    if (typeof m.http === 'number' && m.http >= 500) return { niveau: 'storing', melding: 'Foutmelding van de server (' + m.http + ')' };
    if (typeof m.certDagen === 'number' && m.certDagen < KETEN_GRENS.certLetOpDagen)
        return { niveau: 'letop', melding: 'Certificaat verloopt over ' + m.certDagen + (m.certDagen === 1 ? ' dag' : ' dagen') };
    if (typeof m.ms === 'number' && m.ms > KETEN_GRENS.traagMs)
        return { niveau: 'letop', melding: 'Traag: ' + (m.ms / 1000).toFixed(1) + ' seconden' };
    return { niveau: 'ok', melding: 'Werkt' };
}

// Waar de lampjes vandaan komen (gedeeld door ketentest en dashboard).
const KETEN_BRONNEN = {
    auto: 'https://raw.githubusercontent.com/mailbvandongen-eng/zaaksysteem/status/status.json',
    intern: 'https://raw.githubusercontent.com/mailbvandongen-eng/zaaksysteem/status/status-intern.json',
    handmatig: 'data/storingen.json'
};

// Alle bronnen samenvoegen tot één lampje per station, voor één omgeving.
// omgeving: 'prod' of 'test'
// bronnen = { auto, intern, handmatig, checks, browser }
//   auto/intern: { gecontroleerd, stations: {..productie..}, test: {..test..} }
//   handmatig:   { stations: {..productie..}, test: {..test..} }
//   checks:      { stationId: { uitkomst: 'ja' | 'nee', tijd } } — eigen nalopen in de ketentest (alleen test)
//   browser:     { stationId: { bereikbaar: bool, tijd } } — de browser van de bezoeker (alleen test)
// Voorrang: melding van beheer > ernstigste van (check, meting) > browser.
function bepaalLampjes(stations, bronnen, nu, omgeving) {
    nu = nu || new Date();
    bronnen = bronnen || {};
    const test = omgeving === 'test';
    const deel = b => b && (test ? b.test : b.stations);
    const hand = deel(bronnen.handmatig) || {};
    const checks = test ? (bronnen.checks || {}) : {};
    const browser = test ? (bronnen.browser || {}) : {};
    const minuten = t => (nu - new Date(t)) / 60000;
    const isVers = b => b && b.gecontroleerd && minuten(b.gecontroleerd) <= KETEN_GRENS.oudMinuten;
    const uit = {};

    for (const [id, st] of Object.entries(stations)) {
        if (st.controle === 'geen') { uit[id] = { niveau: 'geen' }; continue; }
        let l = { niveau: 'onbekend', bron: null, melding: test ? 'Nog niet nagelopen' : 'Niet gemeten' };

        const br = browser[id];
        if (br && br.bereikbaar) l = { niveau: 'ok', bron: 'browser', melding: 'Bereikbaar vanaf dit netwerk', gecontroleerd: br.tijd };
        else if (br) l.melding = 'Niet bereikbaar vanaf hier. Werkt alleen binnen het netwerk van Westland.';

        for (const [naam, b] of [['automatisch', bronnen.auto], ['intern', bronnen.intern]]) {
            const m = deel(b) && deel(b)[id];
            if (!m) continue;
            if (!isVers(b)) {
                if (l.bron !== 'browser') l = { niveau: 'onbekend', bron: naam, meting: m, gecontroleerd: b.gecontroleerd, melding: 'Laatste meting is te oud' };
                continue;
            }
            const r = Object.assign({ bron: naam, meting: m, gecontroleerd: b.gecontroleerd }, beoordeelMeting(m));
            if (test && m.http === 403 && r.niveau === 'ok') r.melding = 'Server antwoordt; alleen open binnen het netwerk van Westland';
            if (l.bron !== 'browser' || NIVEAU_ERNST[r.niveau] > NIVEAU_ERNST.ok) l = r;
            else l = Object.assign({}, l, { meting: m });
        }

        const c = checks[id];
        if (c && (c.uitkomst === 'ja' || c.uitkomst === 'nee') && minuten(c.tijd) <= KETEN_GRENS.checkUren * 60) {
            const viaCheck = { niveau: c.uitkomst === 'ja' ? 'ok' : 'storing', bron: 'check', check: c,
                melding: c.uitkomst === 'ja' ? 'Werkt (zelf gecheckt)' : 'Werkt niet (zelf gecheckt)' };
            if (NIVEAU_ERNST[viaCheck.niveau] >= NIVEAU_ERNST[l.niveau]) l = Object.assign({ meting: l.meting, gecontroleerd: l.gecontroleerd }, viaCheck);
            else l = Object.assign({}, l, { check: c });
        } else if (c && l.niveau === 'onbekend' && !l.bron) {
            l.melding = 'Laatste check is ouder dan een dag';
        }

        const h = hand[id];
        if (h && NIVEAU_ERNST[h.niveau] !== undefined) {
            l = Object.assign({}, l, { niveau: h.niveau, bron: 'beheer', melding: h.melding || l.melding, sinds: h.sinds || null });
        }
        uit[id] = l;
    }
    return uit;
}

// Browser: probeer de testadressen (testBrowser). Alleen "bereikbaar" of "niet bereikbaar";
// de browser kan geen statuscode of certificaat lezen van een andere site.
async function browserCheck(stations, wachtMs) {
    const uit = {};
    await Promise.all(Object.entries(stations).filter(([, s]) => s.testBrowser).map(async ([id, s]) => {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), wachtMs || 6000);
        try {
            await fetch(s.testBrowser, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
            uit[id] = { bereikbaar: true, tijd: new Date().toISOString() };
        } catch (e) {
            uit[id] = { bereikbaar: false, tijd: new Date().toISOString() };
        } finally { clearTimeout(t); }
    }));
    return uit;
}

// Welke knopen op een lijn liggen ná een storing? Die krijgen 'hinder'.
function hinderOpLijn(lijn, lampjes) {
    const volgende = {};
    for (const [a, b] of lijn.verbindingen) (volgende[a] = volgende[a] || []).push(b);
    const hinder = new Set();
    const rij = lijn.knopen.filter(k => lampjes[k.s] && lampjes[k.s].niveau === 'storing').map(k => k.s);
    while (rij.length) {
        const s = rij.shift();
        for (const n of volgende[s] || []) if (!hinder.has(n)) { hinder.add(n); rij.push(n); }
    }
    return hinder;
}

// Hinder over de hele kaart: een station met hinder op één lijn heeft die overal.
function hinderOveral(lijnen, lampjes) {
    const alles = new Set();
    for (const l of lijnen) for (const s of hinderOpLijn(l, lampjes)) alles.add(s);
    return alles;
}

// Samenvatting bovenaan: hoeveel stations per kleur, en welke storingen.
function samenvatting(stations, lampjes) {
    const telling = { ok: 0, letop: 0, storing: 0, onbekend: 0 };
    const problemen = [];
    for (const id of Object.keys(stations)) {
        const l = lampjes[id];
        if (!l || l.niveau === 'geen') continue;
        telling[l.niveau]++;
        if (l.niveau === 'storing' || l.niveau === 'letop') problemen.push({ id, naam: stations[id].naam, niveau: l.niveau, melding: l.melding });
    }
    problemen.sort((a, b) => NIVEAU_ERNST[b.niveau] - NIVEAU_ERNST[a.niveau]);
    return { telling, problemen };
}

if (typeof module !== 'undefined') module.exports = { KETEN_GRENS, KETEN_BRONNEN, browserCheck, legUit, beoordeelMeting, bepaalLampjes, hinderOpLijn, hinderOveral, samenvatting };
