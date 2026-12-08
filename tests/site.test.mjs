// Tests voor de gedeelde gegevens en de opbouw van de site. Draaien: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { SYSTEMEN, SYSTEEM_CATEGORIEEN } = require('../js/data-systemen.js');
const { ZAAKTYPEN, ZAAKTYPE_DOMEINEN, PIP_FILTER } = require('../js/data-zaaktypen.js');
const { BEGRIPPEN } = require('../js/data-begrippen.js');
const { KETEN_STATIONS } = require('../js/keten-data.js');
const { ZOEK_PAGINAS } = require('../js/zoekindex.js');

test('systemen: unieke id, bekende categorie en status', () => {
    const ids = SYSTEMEN.map(s => s.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const s of SYSTEMEN) {
        assert.ok(SYSTEEM_CATEGORIEEN.includes(s.categorie), s.naam);
        assert.ok(['live', 'binnenkort', 'gepland', 'standaard'].includes(s.status), s.naam);
        assert.ok(s.wat && s.wat.length > 10, s.naam);
    }
});

test('elk systeemstation op de spoorbaan staat ook in Naslag', () => {
    const ids = new Set(SYSTEMEN.map(s => s.id));
    for (const [id, st] of Object.entries(KETEN_STATIONS))
        if (['systeem', 'koppeling', 'scanner'].includes(st.type) && !['mail', 'website'].includes(id)) assert.ok(ids.has(id), id);
});

test('zaaktypen: bekend domein en status, systeem bestaat', () => {
    const ids = new Set(SYSTEMEN.map(s => s.id));
    for (const z of ZAAKTYPEN) {
        assert.ok(ZAAKTYPE_DOMEINEN.includes(z.domein), z.naam);
        assert.ok(['live', 'gepland', 'niet'].includes(z.status), z.naam);
        if (z.systeem) assert.ok(ids.has(z.systeem), z.naam + ' → ' + z.systeem);
    }
    assert.ok(ZAAKTYPEN.some(z => /balie/i.test(z.naam) && z.status === 'niet'), 'balieprocessen niet aangesloten');
    assert.equal(PIP_FILTER.reduce((n, f) => n + f.documenttypen.length, 0), 51, 'alle 51 documenttypen uit Ketenafstemming');
});

test('aantal aangesloten BZ-producten op de spoorbaan = lijst zaaktypen', () => {
    const { KETEN_AANGESLOTEN_BZ } = require('../js/keten-data.js');
    assert.equal(KETEN_AANGESLOTEN_BZ, ZAAKTYPEN.filter(z => z.domein === 'Burgerzaken' && z.status === 'live').length);
});

test('begrippen: uniek en ingevuld', () => {
    const namen = BEGRIPPEN.map(b => b[0].toLowerCase());
    assert.equal(new Set(namen).size, namen.length);
    for (const [b, u] of BEGRIPPEN) assert.ok(u.length > 15, b);
});

test('versie overal gelijk (site.js, versie.json, ?v= in alle pagina\'s)', () => {
    execFileSync('node', [path.join(root, 'tools/versie.mjs')], { stdio: 'pipe' });
    const { changelog } = (() => { const s = fs.readFileSync(path.join(root, 'js/changelog.js'), 'utf8'); return Function(s + ';return { changelog }')(); })();
    const versie = fs.readFileSync(path.join(root, 'js/site.js'), 'utf8').match(/const VERSIE = '([^']+)'/)[1];
    assert.equal(changelog[0].versie, versie, 'bovenste wijziging hoort bij de huidige versie');
});

test('zoekindex is actueel en heeft ankers die op de pagina bestaan', () => {
    assert.ok(ZOEK_PAGINAS.length > 50);
    for (const z of ZOEK_PAGINAS) {
        const html = fs.readFileSync(path.join(root, z.pad), 'utf8');
        assert.ok(html.includes(`id="${z.anker}"`), z.pad + '#' + z.anker);
    }
});

test('geen inloggegevens of interne adressen in de openbare site', () => {
    const bestanden = [];
    (function zoek(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
        if (f.name.startsWith('.') || ['tests', 'node_modules', 'downloads'].includes(f.name)) continue;
        const p = path.join(d, f.name);
        if (f.isDirectory()) zoek(p); else if (/\.(html|js|json|md)$/.test(f.name)) bestanden.push(p);
    } })(root);
    for (const f of bestanden) {
        const s = fs.readFileSync(f, 'utf8').replace(/<[^>]+>/g, ' ');
        assert.ok(!/Duckstad|wachtwoord:\s*\S{6,}/i.test(s.replace(/opvragen bij Bob/g, '')), 'inloggegevens in ' + path.relative(root, f));
    }
});

test('elke pagina gebruikt de gedeelde opbouw', () => {
    for (const p of ['index.html', 'keten.html', 'status.html', 'storing.html', 'implementatie/omzetten.html', 'rol/beheer.html', 'rol/registratie.html', 'perspectief/behandelaar.html', 'perspectief/kcc.html', 'perspectief/aanvrager.html',
        'componenten/pip.html', 'implementatie/stappenplan.html', 'implementatie/7-vinkjes.html', 'componenten/systemen.html',
        'naslag/zaaktypen.html', 'naslag/begrippen.html']) {
        const s = fs.readFileSync(path.join(root, p), 'utf8');
        assert.match(s, /<div id="zs-kop"><\/div>\s*<script src="(\.\.\/)?js\/site\.js\?v=/, p);
        assert.match(s, /<body data-sectie="[a-z]+" data-pagina="[a-z]+"/, p);
        assert.ok(!/<header>/.test(s), p + ': oude kop');
    }
});
