// Tests voor de ketenkaart. Draaien: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { KETEN_STATIONS: S, KETEN_LIJNEN: L } = require('../js/keten-data.js');
const K = require('../js/keten-status.js');

test('elke knoop, verbinding en rit verwijst naar een bestaand station op die lijn', () => {
    for (const lijn of L) {
        const op = new Set(lijn.knopen.map(k => k.s));
        assert.equal(op.size, lijn.knopen.length, `${lijn.id}: station dubbel op lijn`);
        for (const k of lijn.knopen) assert.ok(S[k.s], `${lijn.id}: onbekend station ${k.s}`);
        for (const [a, b] of lijn.verbindingen) assert.ok(op.has(a) && op.has(b), `${lijn.id}: verbinding ${a}-${b}`);
        for (const rit of lijn.ritten) for (const [s, tekst] of rit.stops) {
            assert.ok(op.has(s), `${lijn.id}/${rit.naam}: stop ${s} niet op lijn`);
            assert.ok(tekst && tekst.length > 5);
        }
    }
});

test('geen twee knopen op dezelfde rij (anders overlappen de namen)', () => {
    for (const lijn of L) {
        const rijen = lijn.knopen.map(k => k.r);
        assert.equal(new Set(rijen).size, rijen.length, lijn.id);
    }
});

test('ritten volgen het spoor: elke stap is een verbinding of een pad over de lijn', () => {
    for (const lijn of L) {
        const volg = {};
        for (const [a, b] of lijn.verbindingen) (volg[a] = volg[a] || []).push(b);
        const bereik = (van, naar) => { const z = [van], gezien = new Set(); while (z.length) { const x = z.pop(); if (x === naar) return true; for (const n of volg[x] || []) if (!gezien.has(n)) { gezien.add(n); z.push(n); } } return false; };
        // Elke stop ligt na een eerdere stop van dezelfde rit (bij een splitsing mag de rit terug naar de wissel).
        for (const rit of lijn.ritten) for (let i = 1; i < rit.stops.length; i++)
            assert.ok(rit.stops.slice(0, i).some(([v]) => bereik(v, rit.stops[i][0])), `${lijn.id}/${rit.naam}: ${rit.stops[i][0]}`);
    }
});

test('automatisch gecontroleerde stations hebben een https-adres; andere niet', () => {
    for (const [id, st] of Object.entries(S)) {
        if (st.controle === 'auto') assert.match(st.url, /^https:\/\//, id);
        else assert.equal(st.url, undefined, id + ': intern adres hoort niet in de openbare site');
        assert.ok(['auto', 'intern', 'handmatig', 'geen'].includes(st.controle), id);
    }
});

test('alle stations die Bob noemde staan erin', () => {
    const namen = Object.values(S).map(s => s.naam + ' ' + (s.leverancier || '')).join(' | ');
    for (const n of ['DigiD', 'Logius', 'DDS', 'eDiensten Burgerzaken', 'SIMform', 'PIP', 'Rx.Enterprise', 'Suite4Sociaal Domein', 'Centric Burgerzaken', 'Dyanix', 'Kofax', 'Corsa'])
        assert.ok(namen.includes(n), n);
});

test('beoordeelMeting: kleuren', () => {
    assert.equal(K.beoordeelMeting({ http: 200, ms: 300, certDagen: 100 }).niveau, 'ok');
    assert.equal(K.beoordeelMeting({ http: 403, ms: 300, certDagen: 100 }).niveau, 'ok', 'server antwoordt = bereikbaar');
    assert.equal(K.beoordeelMeting({ http: 200, ms: 300, certDagen: 12 }).niveau, 'letop');
    assert.match(K.beoordeelMeting({ http: 200, certDagen: 12 }).melding, /12 dagen/);
    assert.match(K.beoordeelMeting({ http: 200, certDagen: 1 }).melding, /1 dag$/);
    assert.equal(K.beoordeelMeting({ http: 200, ms: 8000, certDagen: 100 }).niveau, 'letop');
    assert.equal(K.beoordeelMeting({ http: 502 }).niveau, 'storing');
    assert.equal(K.beoordeelMeting({ fout: 'ENOTFOUND' }).niveau, 'storing');
    assert.equal(K.beoordeelMeting({ http: 200, certDagen: -1 }).niveau, 'storing');
    assert.equal(K.beoordeelMeting(null).niveau, 'onbekend');
});

test('certificaatfout gaat voor "reageert niet" (betere uitleg)', () => {
    const r = K.beoordeelMeting({ fout: 'fetch failed', certFout: 'CERT_HAS_EXPIRED' });
    assert.equal(r.niveau, 'storing');
    assert.match(r.melding, /Certificaat verlopen/);
    assert.match(K.legUit('Hostname/IP does not match certificate\'s altnames'), /hoort niet bij dit adres/);
});

test('bepaalLampjes: voorrang beheer > intern > automatisch, en oude meting wordt grijs', () => {
    const nu = new Date('2026-12-08T12:00:00Z');
    const auto = { gecontroleerd: '2026-12-08T11:50:00Z', stations: { digid: { http: 200, certDagen: 90 }, website: { http: 200, certDagen: 5 } } };
    const intern = { gecontroleerd: '2026-12-08T11:55:00Z', stations: { rxe: { fout: 'ECONNREFUSED' } } };
    const handmatig = { stations: { digid: { niveau: 'storing', melding: 'Landelijke storing', sinds: '2026-12-08' } } };
    const l = K.bepaalLampjes(S, { auto, intern, handmatig }, nu);
    assert.equal(l.digid.niveau, 'storing'); assert.equal(l.digid.bron, 'beheer');
    assert.equal(l.website.niveau, 'letop');
    assert.equal(l.rxe.niveau, 'storing'); assert.equal(l.rxe.bron, 'intern');
    assert.equal(l.suite4sd.niveau, 'onbekend');
    assert.equal(l.inwoner.niveau, 'geen');
    const oud = K.bepaalLampjes(S, { auto: { ...auto, gecontroleerd: '2026-12-08T08:00:00Z' } }, nu);
    assert.equal(oud.digid.niveau, 'onbekend');
    assert.match(oud.digid.melding, /te oud/);
});

test('onbekend niveau in storingen.json wordt genegeerd', () => {
    const l = K.bepaalLampjes(S, { handmatig: { stations: { pip: { niveau: 'rood' } } } }, new Date());
    assert.equal(l.pip.niveau, 'onbekend');
});

test('hinder: alles na een storing op de lijn, niet ervoor en niet op een zijtak', () => {
    const papier = L.find(l => l.id === 'papier');
    const l = K.bepaalLampjes(S, { handmatig: { stations: { kofax: { niveau: 'storing' } } } }, new Date());
    const h = K.hinderOpLijn(papier, l);
    assert.deepEqual([...h].sort(), ['corsa']);
    const sd = L.find(x => x.id === 'sd');
    const l2 = K.bepaalLampjes(S, { handmatig: { stations: { rxe: { niveau: 'storing' } } } }, new Date());
    assert.deepEqual([...K.hinderOpLijn(sd, l2)].sort(), ['enableu', 'pip', 'suite4sd', 'zsdms']);
});

test('samenvatting telt en zet storingen bovenaan', () => {
    const l = K.bepaalLampjes(S, { handmatig: { stations: { kofax: { niveau: 'letop', melding: 'traag' }, rxe: { niveau: 'storing', melding: 'plat' } } } }, new Date());
    const s = K.samenvatting(S, l);
    assert.equal(s.telling.storing, 1); assert.equal(s.telling.letop, 1);
    assert.equal(s.problemen[0].id, 'rxe');
});
