// Browsertest ketenkaart: echte gebruikersroutes op iPhone-formaat (WebKit) en desktop, licht en donker.
// Draaien: PW_DIR=<map met node_modules/playwright-core> WEBKIT=<pad naar pw_run.sh> node tests/keten-browser.mjs
// Schermafbeeldingen komen in tests/uit/ (niet in git).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const req = createRequire((process.env.PW_DIR || root) + '/');
const pw = req('playwright-core');
const uit = path.join(root, 'tests/uit'); fs.mkdirSync(uit, { recursive: true });
const fixture = () => fs.readFileSync(path.join(root, 'tests/fixtures/status.json'), 'utf8').replace('__NU__', new Date(Date.now() - 4 * 60000).toISOString());

const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
let storingen = null;
const server = http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (u === '/data/storingen.json' && storingen) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(storingen)); }
    const f = path.join(root, u === '/' ? 'index.html' : u);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
});
await new Promise(ok => server.listen(0, ok));
const basis = `http://localhost:${server.address().port}/`;

let rawUit = false;
async function nieuw(browser, opties) {
    const ctx = await browser.newContext(opties);
    await ctx.route('https://raw.githubusercontent.com/**', route => {
        if (rawUit) return route.abort();
        if (route.request().url().includes('status-intern')) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, contentType: 'application/json', body: fixture() });
    });
    await ctx.route('https://www.gemeentewestland.nl/**', route => route.fulfill({ status: 200, contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="40"><text x="0" y="28" font-size="22" fill="#44772C" font-family="sans-serif">Westland</text></svg>' }));
    const page = await ctx.newPage();
    const fouten = [];
    page.on('pageerror', e => fouten.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|status of 404/.test(m.text())) fouten.push(m.text()); });
    return { ctx, page, fouten };
}
const geenOverloop = async page => {
    const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(sw <= iw, `horizontaal scrollen: ${sw} > ${iw}`);
};

const wk = await pw.webkit.launch(process.env.WEBKIT ? { executablePath: process.env.WEBKIT } : {});
const iphone = { ...pw.devices['iPhone 13'] };
let n = 0; const ok = t => { n++; console.log('✓', t); };

try {
    for (const schema of ['light', 'dark']) {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone, colorScheme: schema });
        await page.goto(basis + 'keten.html');
        await page.waitForSelector('.kt-tellers span');
        await page.waitForFunction(() => document.getElementById('kt-tijd').textContent.includes('Gecontroleerd'));
        const titel = await page.textContent('#kt-status-titel');
        assert.match(titel, /aandacht/, 'certificaten die bijna verlopen → let op');
        assert.equal(await page.locator('.kt-probleem').count(), 2);
        await geenOverloop(page);
        await page.screenshot({ path: `${uit}/iphone-${schema}-boven.png` });
        await page.screenshot({ path: `${uit}/iphone-${schema}-heel.png`, fullPage: true });

        await page.click('#tab-papier');
        assert.ok(await page.isVisible('#lijn-papier') && !(await page.isVisible('#lijn-sd')));
        assert.ok(await page.isHidden('#lijn-papier .kt-token'), 'geen papiertje zonder rit');
        await page.locator('#lijn-papier').scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${uit}/iphone-${schema}-papier.png`, fullPage: true });

        for (const sel of ['.kt-tab', '.kt-rit-knop', '.kt-rij', '.kt-probleem', 'nav a']) {
            const h = await page.locator(sel + ':visible').first().evaluate(e => e.getBoundingClientRect().height);
            assert.ok(h >= 44, `${sel} is ${h}px hoog`);
        }
        ok(`iPhone ${schema}: laden, samenvatting, tabs, knoppen ≥44px, geen zijwaarts scrollen`);
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Route: meerijden met het papiertje, detailpaneel, opgeslagen lijn, oude cache
    {
        rawUit = false;
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone, colorScheme: 'light' });
        await page.goto(basis + 'keten.html#papier');
        await page.waitForFunction(() => document.getElementById('kt-tijd').textContent.includes('Gecontroleerd'));
        assert.ok(await page.isVisible('#lijn-papier'), 'hash kiest lijn');
        await page.click('#lijn-papier .kt-rit-knop >> nth=0');
        const uitleg = page.locator('#lijn-papier .kt-uitleg');
        assert.match(await uitleg.textContent(), /stap 1 van 4/);
        assert.ok(await page.isVisible('#lijn-papier .kt-token'));
        await uitleg.locator('.volgende').click();
        assert.match(await uitleg.textContent(), /Team Registratie opent de brief/);
        await uitleg.locator('.volgende').click();
        await uitleg.locator('.volgende').click();
        await page.waitForTimeout(700);
        assert.match(await uitleg.textContent(), /werkvoorraad van Team Registratie/);
        assert.equal(await page.locator('#lijn-papier .kt-rij.gedimd').count(), 6, 'stations buiten de rit gedimd');
        await page.screenshot({ path: `${uit}/iphone-rit-papier.png` });
        await uitleg.locator('.volgende').click();
        assert.ok(await uitleg.isHidden(), 'Klaar sluit de rit');
        ok('Meerijden: papiertje Dyanix-route, 4 stappen, dimmen, klaar');

        await page.click('#lijn-papier .kt-rit-knop >> nth=1');
        await page.locator('#lijn-papier .kt-uitleg .volgende').click();
        assert.match(await uitleg.textContent(), /niet in Rx.Enterprise/);
        await page.click('#lijn-papier .kt-rit-knop >> nth=1');
        assert.ok(await uitleg.isHidden(), 'nogmaals tikken stopt de rit');
        ok('Meerijden: Kofax-route en stoppen');

        await page.click('#tab-sd');
        await page.click('#lijn-sd .kt-rij[data-station="website"]');
        await page.waitForSelector('#kt-paneel:not([hidden])');
        const p = await page.textContent('#kt-paneel');
        assert.match(p, /Certificaat/); assert.match(p, /geldig tot/); assert.match(p, /Automatische controle/);
        await page.screenshot({ path: `${uit}/iphone-paneel.png` });
        await page.keyboard.press('Escape');
        assert.ok(await page.isHidden('#kt-paneel'));
        await page.click('#tab-bz');
        await page.click('#lijn-bz .kt-rij[data-station="dds"]');
        assert.match(await page.textContent('#kt-paneel'), /nog bevestigen/);
        await page.click('#kt-sluit');
        ok('Detailpaneel: certificaatgegevens, Escape en sluitknop');

        await page.reload();
        await page.waitForSelector('.kt-tellers span');
        assert.equal(await page.getAttribute('#tab-bz', 'aria-selected'), 'true', 'gekozen lijn onthouden');
        rawUit = true;
        await page.reload();
        await page.waitForFunction(() => document.getElementById('kt-tijd').textContent.includes('Laatst bekende stand'));
        assert.match(await page.textContent('#kt-status-titel'), /aandacht/, 'cache toont laatst bekende lampjes');
        ok('Herladen: lijn onthouden; bron weg → laatst bekende stand');
        rawUit = false;
        assert.deepEqual(fouten.filter(f => !/raw\.githubusercontent|Load failed|network/i.test(f)), []);
        await ctx.close();
    }

    // Storing: spoor gestremd en hinder verderop
    {
        storingen = { stations: { zsdms: { niveau: 'storing', melding: 'Certificaat verlopen bij leverancier', sinds: '2026-12-08' } } };
        const { ctx, page } = await nieuw(wk, { ...iphone, colorScheme: 'dark' });
        await page.goto(basis + 'keten.html#bz');
        await page.waitForFunction(() => document.getElementById('kt-status-titel').textContent.includes('Storing'));
        assert.ok(await page.locator('#lijn-bz .kt-spoor.gestremd').count() >= 3);
        assert.match(await page.textContent('#lijn-bz .kt-rij[data-station="pip"]'), /Hinder/);
        assert.match(await page.textContent('#lijn-bz .kt-rij[data-station="zsdms"]'), /Certificaat verlopen/);
        assert.match(await page.textContent('#tab-sd'), /SD|Sociaal/);
        assert.equal(await page.locator('#tab-sd .stip.storing').count(), 1, 'storing ook zichtbaar op andere lijn met dat station');
        await page.locator('#lijn-bz .kt-rij[data-station="centricbz"]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${uit}/iphone-dark-storing.png` });
        ok('Storing via storingen.json: rood, spoor gestremd, hinder verderop, stip op tab');
        storingen = null;
        await ctx.close();
    }

    // Andere pagina's: menu valt niet over de inhoud op telefoon
    {
        const { ctx, page } = await nieuw(wk, { ...iphone });
        for (const p of ['keten.html', 'index.html', 'componenten/systemen.html', 'perspectief/behandelaar.html', 'implementatie/7-vinkjes.html']) {
            await page.goto(basis + p);
            const navOnder = await page.evaluate(() => document.querySelector('nav').getBoundingClientRect().bottom);
            const [kopOnder, navBoven] = await page.evaluate(() => [document.querySelector('header').getBoundingClientRect().bottom, document.querySelector('nav').getBoundingClientRect().top]);
            assert.ok(kopOnder <= navBoven + 0.5, `${p}: kop (${kopOnder}) valt over menu (${navBoven})`);
            const eerste = await page.evaluate(() => document.querySelector('main').firstElementChild.getBoundingClientRect().top);
            assert.ok(eerste >= navOnder, `${p}: inhoud (${eerste}) onder menu (${navOnder})`);
            assert.ok(await page.isVisible('nav a[href$="keten.html"]'));
            await geenOverloop(page);
        }
        await page.goto(basis + 'index.html');
        await page.screenshot({ path: `${uit}/iphone-index.png` });
        ok('Overige pagina\'s: menu in één rij, Keten-link zichtbaar, inhoud vrij');
        await ctx.close();
    }
} finally {
    await wk.close();
}

// Desktop in Chromium
const ch = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] } : {});
try {
    for (const schema of ['light', 'dark']) {
        const { ctx, page, fouten } = await nieuw(ch, { viewport: { width: 1440, height: 1000 }, colorScheme: schema });
        await page.goto(basis + 'keten.html');
        await page.waitForSelector('.kt-tellers span');
        assert.ok(await page.isHidden('#kt-tabs'));
        for (const id of ['sd', 'bz', 'papier', 'kcc']) assert.ok(await page.isVisible('#lijn-' + id));
        await page.screenshot({ path: `${uit}/desktop-${schema}.png`, fullPage: true });
        await page.click('#lijn-papier .kt-rij[data-station="kofax"]');
        await page.screenshot({ path: `${uit}/desktop-${schema}-paneel.png` });
        assert.deepEqual(fouten, []);
        await ctx.close();
    }
    ok('Desktop licht en donker: vier lijnen naast elkaar, paneel rechts');
} finally {
    await ch.close();
    server.close();
}
console.log(`\n${n} routes groen`);
