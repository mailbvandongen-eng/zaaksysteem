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
        assert.ok(['auto', 'check', 'geen'].includes(st.controle), id);
        if (st.testUrl) assert.match(st.testUrl, /^https:\/\//, id);
        if (st.controle !== 'geen') assert.ok(st.mis && st.mis.length >= 2, id + ': minstens twee punten "waar het mis kan gaan"');
    }
});

test('alle stations die Bob noemde staan erin, en wat buiten beschouwing blijft niet', () => {
    const namen = Object.values(S).map(s => s.naam + ' ' + (s.leverancier || '')).join(' | ');
    for (const n of ['DigiD', 'Logius', 'BRP', 'GBA-V', 'DDS', 'Centric eDiensten', 'SIMform', 'Centrale PIP', 'Rx.Enterprise', 'Rx.Front', 'Suite4SD', 'Centric Burgerzaken', 'Dyanix', 'Kofax', 'Corsa', 'Team Registratie', 'Notificatie per e-mail'])
        assert.ok(namen.includes(n), n);
    for (const n of ['Key2', 'Mission', 'Stratech', 'JVS', 'DiVault', 'Belasting'])
        assert.ok(!namen.includes(n), n + ' hoort er niet in');
});

test('de vier vragen zijn de eerste vier lijnen; DDS voedt precies vier systemen', () => {
    assert.deepEqual(L.slice(0, 4).map(l => l.vraag), ['Ik wil iets aanvullen', 'Ik wil iets vragen', 'Ik wil iets aanvragen', 'Ik wil iets inzien of toevoegen']);
    const brp = L.find(l => l.id === 'brpstroom');
    assert.deepEqual(brp.verbindingen.filter(([a]) => a === 'dds').map(([, b]) => b).sort(), ['centricbz', 'rxe', 'simform', 'suite4sd']);
});

test('wissel aangesloten: Dyanix → Rx.E, Kofax → Corsa, mail of brief', () => {
    const aanv = L.find(l => l.id === 'aanvullen').verbindingen.map(v => v.join('>'));
    for (const v of ['aangesloten>dyanix', 'dyanix>rxe', 'aangesloten>kofax', 'kofax>corsa']) assert.ok(aanv.includes(v), v);
    const antw = L.find(l => l.id === 'antwoord').verbindingen.map(v => v.join('>'));
    for (const v of ['aangesloten>rxe', 'rxe>mail', 'aangesloten>brief']) assert.ok(antw.includes(v), v);
    assert.match(S.aangesloten.wissel.map(w => w.join(' ')).join(' '), /9 producten.*balieprocessen/);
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
    assert.match(l.suite4sd.melding, /Niet gemeten/);
    assert.equal(l.inwoner.niveau, 'geen');
    const oud = K.bepaalLampjes(S, { auto: { ...auto, gecontroleerd: '2026-12-08T08:00:00Z' } }, nu);
    assert.equal(oud.digid.niveau, 'onbekend');
    assert.match(oud.digid.melding, /te oud/);
});

test('onbekend niveau in storingen.json wordt genegeerd', () => {
    const l = K.bepaalLampjes(S, { handmatig: { stations: { pip: { niveau: 'rood' } } } }, new Date());
    assert.equal(l.pip.niveau, 'onbekend');
});

test('productie en test zijn gescheiden: meting en melding per omgeving', () => {
    const nu = new Date('2026-12-08T12:00:00Z');
    const auto = { gecontroleerd: '2026-12-08T11:55:00Z', stations: { simform: { http: 200, certDagen: 100 } }, test: { simform: { http: 403, certDagen: 135 }, digid: { http: 302, certDagen: 12 } } };
    const b = { auto, handmatig: { stations: { corsa: { niveau: 'storing' } }, test: { dds: { niveau: 'letop' } } } };
    const p = K.bepaalLampjes(S, b, nu, 'prod'), t = K.bepaalLampjes(S, b, nu, 'test');
    assert.equal(p.simform.niveau, 'ok'); assert.equal(t.simform.niveau, 'ok');
    assert.match(t.simform.melding, /alleen open binnen het netwerk/);
    assert.equal(p.digid.niveau, 'onbekend'); assert.equal(t.digid.niveau, 'letop');
    assert.equal(p.corsa.niveau, 'storing'); assert.equal(t.corsa.niveau, 'onbekend');
    assert.equal(p.dds.niveau, 'onbekend'); assert.equal(t.dds.niveau, 'letop');
});

test('koppelingen: van en naar bestaan, met uitleg en waar het mis kan gaan', () => {
    const { KOPPELINGEN } = require('../js/data-koppelingen.js');
    const { SYSTEMEN } = require('../js/data-systemen.js');
    const bestaat = id => S[id] || SYSTEMEN.some(x => x.id === id);
    assert.ok(KOPPELINGEN.length >= 10);
    for (const k of KOPPELINGEN) {
        assert.ok(bestaat(k.van) && bestaat(k.naar), k.van + ' → ' + k.naar);
        assert.ok(k.via && k.wat && k.let.length >= 1, k.van + ' → ' + k.naar);
    }
});
test('samenvatting telt en zet storingen bovenaan', () => {
    const l = K.bepaalLampjes(S, { handmatig: { stations: { kofax: { niveau: 'letop', melding: 'traag' }, rxe: { niveau: 'storing', melding: 'plat' } } } }, new Date());
    const s = K.samenvatting(S, l);
    assert.equal(s.telling.storing, 1); assert.equal(s.telling.letop, 1);
    assert.equal(s.problemen[0].id, 'rxe');
});
