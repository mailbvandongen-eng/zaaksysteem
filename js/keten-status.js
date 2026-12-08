// Certificaten en koppelingen: beoordeling van metingen. Werkt in de browser en in Node (tests en controle-script).

const KETEN_GRENS = {
    certLetOpDagen: 30,   // certificaat verloopt binnen 30 dagen → oranje
    traagMs: 5000,        // langer dan 5 seconden → oranje
    oudMinuten: 120       // automatische meting ouder dan 2 uur → grijs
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

// Waar de metingen vandaan komen (certificaten en koppelingen).
const KETEN_BRONNEN = {
    auto: 'https://raw.githubusercontent.com/mailbvandongen-eng/zaaksysteem/status/status.json',
    intern: 'https://raw.githubusercontent.com/mailbvandongen-eng/zaaksysteem/status/status-intern.json',
    handmatig: 'data/storingen.json'
};

// Meting en melding samenvoegen tot één status per station, voor één omgeving.
// omgeving: 'prod' of 'test'
// bronnen = { auto, intern, handmatig }
//   auto/intern: { gecontroleerd, stations: {..productie..}, test: {..test..} }
//   handmatig:   { stations: {..productie..}, test: {..test..} } (data/storingen.json)
// Voorrang: melding van beheer > meting. Meting ouder dan 2 uur → onbekend.
function bepaalLampjes(stations, bronnen, nu, omgeving) {
    nu = nu || new Date();
    bronnen = bronnen || {};
    const test = omgeving === 'test';
    const deel = b => b && (test ? b.test : b.stations);
    const hand = deel(bronnen.handmatig) || {};
    const isVers = b => b && b.gecontroleerd && (nu - new Date(b.gecontroleerd)) / 60000 <= KETEN_GRENS.oudMinuten;
    const uit = {};

    for (const [id, st] of Object.entries(stations)) {
        if (st.controle === 'geen') { uit[id] = { niveau: 'geen' }; continue; }
        let l = { niveau: 'onbekend', bron: null, melding: 'Niet gemeten' };
        for (const [naam, b] of [['automatisch', bronnen.auto], ['intern', bronnen.intern]]) {
            const m = deel(b) && deel(b)[id];
            if (!m) continue;
            if (!isVers(b)) { l = { niveau: 'onbekend', bron: naam, meting: m, gecontroleerd: b.gecontroleerd, melding: 'Laatste meting is te oud' }; continue; }
            l = Object.assign({ bron: naam, meting: m, gecontroleerd: b.gecontroleerd }, beoordeelMeting(m));
            if (test && m.http === 403 && l.niveau === 'ok') l.melding = 'Server antwoordt; alleen open binnen het netwerk van Westland';
        }
        const h = hand[id];
        if (h && NIVEAU_ERNST[h.niveau] !== undefined) l = Object.assign({}, l, { niveau: h.niveau, bron: 'beheer', melding: h.melding || l.melding, sinds: h.sinds || null });
        uit[id] = l;
    }
    return uit;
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

if (typeof module !== 'undefined') module.exports = { KETEN_GRENS, KETEN_BRONNEN, legUit, beoordeelMeting, bepaalLampjes, samenvatting };
