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
        if (st.controle !== 'geen') {
            assert.ok(st.check && st.check.vraag && st.check.test, id + ': check met vraag en test');
            assert.ok(st.check.oorzaken.length >= 2, id + ': oorzaak A en B');
        }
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
    assert.match(K.bepaalLampjes(S, {}, nu, 'test').suite4sd.melding, /niet nagelopen/);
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
    const aanv = L.find(l => l.id === 'aanvullen');
    const l = K.bepaalLampjes(S, { handmatig: { stations: { kofax: { niveau: 'storing' } } } }, new Date());
    assert.deepEqual([...K.hinderOpLijn(aanv, l)].sort(), ['corsa']);
    const aanvr = L.find(x => x.id === 'aanvragen');
    const l2 = K.bepaalLampjes(S, { handmatig: { stations: { brp: { niveau: 'storing' } } } }, new Date());
    assert.ok(K.hinderOpLijn(aanvr, l2).has('simform'));
    assert.ok(!K.hinderOpLijn(aanvr, l2).has('digid'));
});

test('productie en test zijn gescheiden: checks en browser tellen alleen voor test', () => {
    const nu = new Date('2026-12-08T12:00:00Z');
    const auto = { gecontroleerd: '2026-12-08T11:55:00Z', stations: { simform: { http: 200, certDagen: 100 } }, test: { simform: { http: 403, certDagen: 135 } } };
    const b = { auto, checks: { rxe: { uitkomst: 'nee', tijd: '2026-12-08T11:00:00Z' } }, browser: { pip: { bereikbaar: true, tijd: '2026-12-08T11:59:00Z' } },
        handmatig: { stations: { corsa: { niveau: 'storing' } }, test: { dds: { niveau: 'letop' } } } };
    const p = K.bepaalLampjes(S, b, nu, 'prod'), t = K.bepaalLampjes(S, b, nu, 'test');
    assert.equal(p.rxe.niveau, 'onbekend'); assert.equal(t.rxe.niveau, 'storing');
    assert.equal(p.pip.niveau, 'onbekend'); assert.equal(t.pip.niveau, 'ok'); assert.equal(t.pip.bron, 'browser');
    assert.equal(p.corsa.niveau, 'storing'); assert.equal(t.corsa.niveau, 'onbekend');
    assert.equal(p.dds.niveau, 'onbekend'); assert.equal(t.dds.niveau, 'letop');
    assert.equal(t.simform.niveau, 'ok'); assert.match(t.simform.melding, /alleen open binnen het netwerk/);
    const buiten = K.bepaalLampjes(S, { browser: { pip: { bereikbaar: false, tijd: nu.toISOString() } } }, nu, 'test');
    assert.equal(buiten.pip.niveau, 'onbekend', 'buiten het netwerk nooit rood');
    assert.match(buiten.pip.melding, /binnen het netwerk van Westland/);
});

test('storingswijzer: elk symptoom verwijst naar bestaande stations op een bestaande lijn', () => {
    const { STORINGEN } = require('../js/data-storingen.js');
    assert.ok(STORINGEN.length >= 8);
    for (const st of STORINGEN) {
        assert.ok(L.some(l => l.id === st.lijn), st.id);
        for (const id of st.stations) assert.ok(S[id], st.id + ' → ' + id);
    }
});

test('testritten: elke stap op een bestaand station, met opdracht, vraag en oorzaken; geen wachtwoord', () => {
    const { TESTRITTEN } = require('../js/data-testritten.js');
    assert.ok(TESTRITTEN.length >= 1);
    for (const r of TESTRITTEN) {
        assert.ok(L.some(l => l.id === r.lijn), r.id);
        for (const st of r.stappen) {
            assert.ok(S[st.station], r.id + ' → ' + st.station);
            assert.ok(st.opdracht && st.vraag, r.id + ': ' + st.titel);
            assert.ok((st.oorzaken || (S[st.station].check || {}).oorzaken || []).length >= 2, r.id + ': oorzaken bij ' + st.titel);
            if (st.link) assert.match(st.link[1], /^https:\/\//);
        }
        assert.ok(!/Duckstad|wachtwoord\s*[:=]/i.test(JSON.stringify(r).replace(/Wachtwoord: opvragen bij Bob/g, '')));
    }
});

test('testgegevens bevatten geen wachtwoord', () => {
    const { KETEN_TESTINFO } = require('../js/keten-data.js');
    assert.ok(!/wachtwoord\s*[:=]|Duckstad/i.test(JSON.stringify(KETEN_TESTINFO).replace(/Wachtwoord: opvragen bij Bob/g, '')));
});

test('DDS valt uit → hinder bij alle gevoede systemen, op elke lijn', () => {
    const l = K.bepaalLampjes(S, { checks: { dds: { uitkomst: 'nee', tijd: new Date().toISOString() } } }, new Date(), 'test');
    assert.equal(l.dds.niveau, 'storing');
    const h = K.hinderOveral(L, l);
    for (const id of ['centricbz', 'suite4sd', 'rxe', 'simform']) assert.ok(h.has(id), id);
});

test('eigen check: ja = groen, nee = rood, ouder dan een dag telt niet, meting die erger is wint', () => {
    const nu = new Date('2026-12-08T12:00:00Z');
    const vers = '2026-12-08T11:00:00Z', oud = '2026-12-06T11:00:00Z';
    let l = K.bepaalLampjes(S, { checks: { rxe: { uitkomst: 'ja', tijd: vers }, corsa: { uitkomst: 'nee', tijd: vers }, kofax: { uitkomst: 'ja', tijd: oud } } }, nu, 'test');
    assert.equal(l.rxe.niveau, 'ok'); assert.equal(l.rxe.bron, 'check');
    assert.equal(l.corsa.niveau, 'storing');
    assert.equal(l.kofax.niveau, 'onbekend'); assert.match(l.kofax.melding, /ouder dan een dag/);
    const auto = { gecontroleerd: '2026-12-08T11:55:00Z', stations: {}, test: { website: { http: 200, certDagen: 12 } } };
    l = K.bepaalLampjes(S, { auto, checks: { website: { uitkomst: 'ja', tijd: vers } } }, nu, 'test');
    assert.equal(l.website.niveau, 'letop', 'certificaat bijna verlopen blijft zichtbaar');
    l = K.bepaalLampjes(S, { auto, checks: { website: { uitkomst: 'nee', tijd: vers } } }, nu, 'test');
    assert.equal(l.website.niveau, 'storing');
    l = K.bepaalLampjes(S, { checks: { rxe: { uitkomst: 'ja', tijd: vers } }, handmatig: { test: { rxe: { niveau: 'storing', melding: 'onderhoud' } } } }, nu, 'test');
    assert.equal(l.rxe.niveau, 'storing', 'melding van beheer gaat voor');
});

test('samenvatting telt en zet storingen bovenaan', () => {
    const l = K.bepaalLampjes(S, { handmatig: { stations: { kofax: { niveau: 'letop', melding: 'traag' }, rxe: { niveau: 'storing', melding: 'plat' } } } }, new Date());
    const s = K.samenvatting(S, l);
    assert.equal(s.telling.storing, 1); assert.equal(s.telling.letop, 1);
    assert.equal(s.problemen[0].id, 'rxe');
});
