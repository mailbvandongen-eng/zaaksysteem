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
        assert.match(await page.textContent('#kt-status-titel'), /1 station vraagt aandacht/, 'certificaat website bijna verlopen');
        assert.deepEqual(await page.$$eval('.kt-tab', t => t.map(x => x.textContent.trim())), ['Aanvullen', 'Vragen', 'Aanvragen', 'Inzien of toevoegen', 'Antwoord', 'BRP-gegevens']);
        await geenOverloop(page);
        await page.screenshot({ path: `${uit}/iphone-${schema}-boven.png` });
        await page.locator('#lijn-aanvullen').scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${uit}/iphone-${schema}-aanvullen.png` });
        await page.click('#tab-aanvragen');
        await page.locator('#lijn-aanvragen').scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${uit}/iphone-${schema}-aanvragen.png`, fullPage: true });
        await page.click('#tab-brpstroom');
        assert.ok(await page.isVisible('#lijn-brpstroom .kt-test'), 'testomgeving zichtbaar');
        await page.screenshot({ path: `${uit}/iphone-${schema}-brp.png`, fullPage: true });
        for (const sel of ['.kt-tab', '.kt-rit-knop', '.kt-rij', '.kt-probleem', 'nav a']) {
            const h = await page.locator(sel + ':visible').first().evaluate(e => e.getBoundingClientRect().height);
            assert.ok(h >= 44, `${sel} is ${h}px hoog`);
        }
        ok(`iPhone ${schema}: zes lijnen, samenvatting, testomgeving, knoppen ≥44px, geen zijwaarts scrollen`);
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Nalopen: Ja/Nee per station, oorzaken, samenvatting, onthouden, wissen
    {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone, colorScheme: 'light' });
        await page.goto(basis + 'keten.html#aanvullen');
        await page.waitForFunction(() => document.getElementById('kt-tijd').textContent.includes('Gecontroleerd'));
        const u = page.locator('#lijn-aanvullen .kt-uitleg');
        await page.click('#lijn-aanvullen .kt-rit-knop.nalopen');
        assert.match(await u.textContent(), /1 van 4 · Dyanix/);
        await u.locator('.kt-ja').click();
        assert.match(await u.textContent(), /2 van 4 · Rx.Enterprise/);
        assert.equal(await page.getAttribute('#lijn-aanvullen g[data-station="dyanix"] circle.lamp-ok', 'class') !== null, true, 'Dyanix groen');
        await u.locator('.kt-nee').click();
        assert.match(await u.textContent(), /Waarschijnlijk A of B/);
        assert.match(await u.textContent(), /ZS-DMS/);
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${uit}/iphone-nalopen-nee.png` });
        await u.locator('.volgende').click();
        assert.match(await u.textContent(), /3 van 4 · Kofax/);
        await u.locator('.kt-ja').click();
        await u.locator('.kt-ja').click();
        assert.match(await u.textContent(), /1 werkt niet/);
        assert.match(await u.textContent(), /3 werkt/);
        assert.match(await page.textContent('#kt-status-titel'), /Storing op 1 station/);
        await page.screenshot({ path: `${uit}/iphone-nalopen-klaar.png` });
        await u.locator('.volgende').click();
        assert.ok(await u.isHidden());
        ok('Nalopen: Ja → groen en door, Nee → oorzaak A/B, samenvatting');

        await page.click('#tab-vragen');
        assert.match(await page.textContent('#lijn-vragen .kt-rij[data-station="rxe"]'), /Werkt niet/, 'zelfde station, zelfde lampje op andere lijn');
        await page.click('#tab-inzien');
        assert.equal(await page.locator('#tab-inzien .stip.storing').count(), 1);
        await page.reload();
        await page.waitForSelector('.kt-tellers span');
        assert.match(await page.textContent('#kt-status-titel'), /Storing op 1 station/, 'checks onthouden na herladen');
        assert.equal(await page.getAttribute('#tab-inzien', 'aria-selected'), 'true', 'gekozen lijn onthouden');
        ok('Checks gelden op alle lijnen en blijven na herladen');

        await page.click('#lijn-inzien .kt-rij[data-station="pip"]');
        await page.waitForSelector('#kt-paneel:not([hidden])');
        await page.click('#kt-paneel .kt-check .kt-nee');
        assert.match(await page.textContent('#kt-paneel .lampblok'), /Werkt niet/);
        await page.screenshot({ path: `${uit}/iphone-paneel-check.png` });
        await page.click('#kt-paneel .kt-check .kt-ja');
        assert.match(await page.textContent('#kt-paneel .lampblok'), /Werkt/);
        await page.keyboard.press('Escape');
        await page.click('#tab-aanvullen');
        await page.click('#lijn-aanvullen .kt-rij[data-station="aangesloten"]');
        const w = await page.textContent('#kt-paneel');
        assert.match(w, /10 producten/); assert.match(w, /balieprocessen/); assert.match(w, /Dyanix/); assert.match(w, /brief/);
        await page.screenshot({ path: `${uit}/iphone-paneel-wissel.png` });
        await page.click('#kt-sluit');
        ok('Paneel: check met Ja/Nee, wissel met uitleg');

        await page.click('#kt-wis');
        assert.match(await page.textContent('#kt-status-titel'), /aandacht/);
        assert.equal(await page.locator('#kt-wis').count(), 0);
        ok('Mijn checks wissen');

        rawUit = true;
        await page.reload();
        await page.waitForFunction(() => document.getElementById('kt-tijd').textContent.includes('Laatst bekende stand'));
        rawUit = false;
        ok('Bron weg → laatst bekende stand');
        assert.deepEqual(fouten.filter(f => !/raw\.githubusercontent|Load failed|network/i.test(f)), []);
        await ctx.close();
    }

    // Meerijden en DDS-storing
    {
        const { ctx, page } = await nieuw(wk, { ...iphone, colorScheme: 'dark' });
        await page.goto(basis + 'keten.html#aanvullen');
        await page.waitForSelector('.kt-tellers span');
        await page.click('#lijn-aanvullen .kt-rit-knop[data-rit="1"]');
        const u = page.locator('#lijn-aanvullen .kt-uitleg');
        for (let i = 0; i < 4; i++) await u.locator('.volgende').click();
        assert.match(await u.textContent(), /Corsa/);
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${uit}/iphone-dark-rit-kofax.png` });
        await u.locator('.volgende').click();
        assert.ok(await u.isHidden());
        ok('Meerijden: brief bij niet-aangesloten zaaktype via Kofax naar Corsa');

        await page.click('#tab-brpstroom');
        await page.click('#lijn-brpstroom .kt-rij[data-station="dds"]');
        assert.match(await page.textContent('#kt-paneel'), /familie Duck/);
        await page.click('#kt-paneel .kt-check .kt-nee');
        await page.click('#kt-sluit');
        assert.ok(await page.locator('#lijn-brpstroom .kt-spoor.gestremd').count() >= 4);
        await page.click('#tab-aanvragen');
        assert.match(await page.textContent('#lijn-aanvragen .kt-rij[data-station="simform"]'), /Hinder/);
        await page.click('#tab-brpstroom');
        await page.screenshot({ path: `${uit}/iphone-dark-dds-storing.png`, fullPage: true });
        ok('DDS werkt niet → spoor gestremd en hinder bij gevoede systemen op andere lijnen');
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
        for (const id of ['aanvullen', 'vragen', 'aanvragen', 'inzien', 'antwoord', 'brpstroom']) assert.ok(await page.isVisible('#lijn-' + id));
        await page.screenshot({ path: `${uit}/desktop-${schema}.png`, fullPage: true });
        await page.click('#lijn-aanvullen .kt-rij[data-station="aangesloten"]');
        await page.screenshot({ path: `${uit}/desktop-${schema}-paneel.png` });
        assert.deepEqual(fouten, []);
        await ctx.close();
    }
    ok('Desktop licht en donker: zes lijnen in drie kolommen, paneel rechts');
} finally {
    await ch.close();
    server.close();
}
console.log(`\n${n} routes groen`);
