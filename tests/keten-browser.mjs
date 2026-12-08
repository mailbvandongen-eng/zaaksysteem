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
    // Start en ketenkaart, licht en donker
    for (const schema of ['light', 'dark']) {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone, colorScheme: schema });
        await page.goto(basis + 'index.html');
        await page.waitForSelector('.st-lijn');
        assert.match(await page.textContent('main h2'), /Zaakgericht werken/);
        assert.deepEqual(await page.$$eval('.zs-tabbalk .zs-tab span', e => e.map(x => x.textContent)), ['Start', 'Mijn rol', 'Architectuur', 'Aansluiten', 'Naslag']);
        assert.match(await page.textContent('#st-stand'), /22\s*zaaktypen aangesloten/);
        assert.equal(await page.locator('.st-ingang', { hasText: 'Ketentest' }).count(), 0, 'geen ketentest meer');
        await page.screenshot({ path: `${uit}/iphone-${schema}-start.png`, fullPage: true });
        await page.click('.st-lijn[href="keten.html#aanvragen"]');
        await page.waitForURL(/keten\.html#aanvragen/);
        await page.waitForSelector('#lijn-aanvragen .kt-rij');
        assert.match(await page.textContent('main h2'), /Ketenkaart/);
        assert.equal(await page.getAttribute('#tab-aanvragen', 'aria-selected'), 'true');
        assert.deepEqual(await page.$$eval('.kt-tab', t => t.map(x => x.textContent.trim())), ['Aanvullen', 'Vragen', 'Aanvragen', 'Inzien of toevoegen', 'Antwoord', 'BRP-gegevens']);
        assert.equal(await page.locator('.kt-status, .kt-rit-knop.nalopen, #rit, .lamp-ok, .lamp-onbekend').count(), 0, 'geen lampjes, nalopen of testrit');
        await geenOverloop(page);
        await page.screenshot({ path: `${uit}/iphone-${schema}-kaart.png`, fullPage: true });
        await page.click('#lijn-aanvragen .kt-rij[data-station="simform"]');
        await page.waitForSelector('#kt-paneel:not([hidden])');
        const p = await page.textContent('#kt-paneel');
        assert.match(p, /Koppelingen/); assert.match(p, /SIMform → Rx.Enterprise/); assert.match(p, /Waar het mis kan gaan/);
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${uit}/iphone-${schema}-paneel.png` });
        await page.keyboard.press('Escape');
        for (const sel of ['.kt-tab', '.kt-rit-knop', '.kt-rij', '.zs-tabbalk .zs-tab', '.zs-zoekknop']) {
            const h = await page.locator(sel + ':visible').first().evaluate(e => e.getBoundingClientRect().height);
            assert.ok(h >= 44, `${sel} is ${h}px hoog`);
        }
        ok(`iPhone ${schema}: start → ketenkaart, zes lijnen zonder lampjes, stationspaneel met koppelingen, knoppen ≥44px`);
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Rijd mee (uitleg) en de wissel
    {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone });
        await page.goto(basis + 'keten.html#aanvullen');
        await page.waitForSelector('#lijn-aanvullen .kt-rit-knop');
        await page.click('#lijn-aanvullen .kt-rit-knop[data-rit="1"]');
        const u = page.locator('#lijn-aanvullen .kt-uitleg');
        assert.match(await u.textContent(), /Papier aan de balie · stap 1 van 5/);
        for (let i = 0; i < 4; i++) await u.locator('.volgende').click();
        assert.match(await u.textContent(), /werkvoorraad in Rx.Enterprise/);
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${uit}/iphone-rijdmee.png` });
        await u.locator('.volgende').click();
        assert.ok(await u.isHidden());
        await page.click('#lijn-aanvullen .kt-rij[data-station="aangesloten"]');
        const w = await page.textContent('#kt-paneel');
        assert.match(w, /9 producten/); assert.match(w, /balieprocessen/);
        await page.keyboard.press('Escape');
        await page.reload();
        await page.waitForSelector('.kt-tab');
        assert.equal(await page.getAttribute('#tab-aanvullen', 'aria-selected'), 'true', 'gekozen lijn onthouden');
        ok('Rijd mee: balie → postkamer → Dyanix → Rx.Enterprise; wissel met 9 producten; lijn onthouden');
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Certificaten en koppelingen
    {
        storingen = { stations: { rxe: { niveau: 'storing', melding: 'Certificaat verlopen bij leverancier', sinds: '2026-12-09' } }, test: {} };
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone });
        await page.goto(basis + 'koppelingen.html');
        await page.waitForFunction(() => document.getElementById('kp-tijd').textContent.includes('Laatste meting'));
        const certs = await page.$$eval('.kp-cert', e => e.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
        assert.match(certs[0], /Gemeentewestland\.nl.*Productie.*12 dagen/, 'kortst geldige certificaat bovenaan');
        assert.ok(certs.some(c => /SIMform.*Test.*preproductie.*alleen open binnen het netwerk/.test(c)), 'testomgeving gemeten');
        assert.equal(await page.locator('.kp-cert.letop').count(), 1);
        assert.ok(await page.locator('.kp-koppeling').count() >= 10);
        assert.match(await page.textContent('#kp-lijst'), /Centric Cloud Adapter/);
        await geenOverloop(page);
        await page.screenshot({ path: `${uit}/iphone-koppelingen.png`, fullPage: true });
        await page.goto(basis + 'status.html');
        await page.waitForURL(/koppelingen\.html/);
        storingen = null;
        ok('Certificaten en koppelingen: gemeten certificaten (productie en test), kortste eerst; koppelingen met waar het mis kan gaan; oude link werkt');
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Opbouw op elke pagina
    {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone });
        const paginas = ['index.html', 'keten.html', 'koppelingen.html', 'implementatie/omzetten.html', 'rol/beheer.html', 'rol/registratie.html',
            'perspectief/behandelaar.html', 'perspectief/kcc.html', 'perspectief/aanvrager.html', 'componenten/pip.html',
            'implementatie/stappenplan.html', 'implementatie/7-vinkjes.html', 'componenten/systemen.html', 'naslag/zaaktypen.html', 'naslag/begrippen.html'];
        for (const p of paginas) {
            await page.goto(basis + p);
            await page.waitForSelector('.zs-tabbalk');
            const m = await page.evaluate(() => {
                const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
                const kop = r('header.zs-kop'), sub = r('nav.zs-sub'), balk = r('nav.zs-tabbalk'), h2 = r('main h2');
                return { kop: kop.bottom, sub: sub ? [sub.top, sub.bottom] : null, balkTop: balk.top, vh: innerHeight, h2: h2 ? h2.top : null,
                    actief: document.querySelectorAll('.zs-tabbalk .zs-tab.actief').length,
                    test: /ketentest|nalopen|testrit|json|github|endpoint/i.test(document.querySelector('main').textContent) };
            });
            const onder = m.sub ? m.sub[1] : m.kop;
            assert.ok(m.h2 === null || m.h2 >= onder, `${p}: titel onder kop/submenu`);
            assert.ok(m.balkTop > m.vh - 120, `${p}: tabbalk onderin`);
            assert.equal(m.actief, 1, p + ': één ingang actief');
            assert.ok(!m.test, p + ': testtool-resten of technische termen');
            await geenOverloop(page);
        }
        ok('Alle 15 pagina\'s: kop, submenu, tabbalk onderin, niets overlapt, geen testtool-resten');
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Zoeken
    {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone, colorScheme: 'dark' });
        await page.goto(basis + 'naslag/begrippen.html');
        await page.click('#zs-zoekknop');
        await page.fill('#zs-zoekveld', 'uittreksel');
        await page.waitForSelector('.zs-resultaat');
        const soorten = await page.$$eval('.zs-resultaat .zs-soort', e => e.map(x => x.textContent));
        for (const s of ['Zaaktype', 'Zichtbaar op PIP']) assert.ok(soorten.includes(s), 'resultaat ' + s);
        await page.fill('#zs-zoekveld', 'Kofax');
        assert.ok((await page.$$eval('.zs-resultaat .zs-soort', e => e.map(x => x.textContent))).includes('Station'));
        await page.screenshot({ path: `${uit}/iphone-dark-zoeken.png` });
        await page.locator('.zs-resultaat', { hasText: 'Station' }).first().click();
        await page.waitForSelector('#kt-paneel:not([hidden])');
        assert.match(await page.textContent('#kt-paneel h3'), /Kofax/);
        ok('Zoeken: zaaktypen, documenttypen en stations; station opent op de spoorbaan');
        await page.goto(basis + 'index.html');
        await page.keyboard.press('/');
        await page.fill('#zs-zoekveld', 'gebruikers acceptatietest');
        await page.waitForSelector('.zs-resultaat');
        assert.match(await page.textContent('.zs-resultaat'), /GAT|Acceptatietest/i);
        await page.locator('.zs-resultaat').first().click();
        await page.waitForLoadState();
        ok('Zoeken met /-toets, meerdere woorden, naar begrip of paginakop');
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Naslag: filters, links, systemen
    {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone });
        await page.goto(basis + 'naslag/zaaktypen.html');
        await page.waitForSelector('.nl-rij');
        const alle = await page.locator('.nl-rij').count();
        await page.click('#nl-status button[data-w="gepland"]');
        const gepland = await page.locator('.nl-rij').count();
        assert.ok(gepland > 0 && gepland < alle);
        assert.match(await page.textContent('#nl-telling'), new RegExp(`${gepland} van ${alle}`));
        await page.click('#nl-domein button[data-w="Burgerzaken"]');
        await page.click('#nl-status button[data-w=""]');
        assert.ok(await page.locator('.nl-rij', { hasText: 'Balieprocessen' }).isVisible());
        await page.goto(basis + 'naslag/zaaktypen.html?zoek=B0327#pip');
        await page.waitForSelector('details[open]');
        assert.match(await page.textContent('details[open]'), /Donorverklaring/);
        await page.screenshot({ path: `${uit}/iphone-zaaktypen-pip.png` });
        ok('Zaaktypen: filter op status en domein, ?zoek opent documenttypen');

        await page.goto(basis + 'componenten/systemen.html#sys-dds');
        await page.waitForSelector('#sys-dds.nl-licht');
        assert.match(await page.textContent('#sys-dds'), /familie Duck/);
        await page.click('#sys-dds .nl-spoorlink');
        await page.waitForSelector('#kt-paneel:not([hidden])');
        assert.match(await page.textContent('#kt-paneel h3'), /DDS/);
        ok('Systemen: anker uit zoeken, link naar station op de spoorbaan');

        await page.goto(basis + 'implementatie/7-vinkjes.html');
        assert.match(await page.textContent('#nl-live'), /Uittreksel BRP/);
        assert.match(await page.textContent('#nl-live'), /Gehandicaptenparkeerkaart/);
        ok('Ketenafstemming: live zaaktypen uit dezelfde bron');

        await page.goto(basis + 'rol/registratie.html');
        await page.fill('#tr-zoek', 'starters');
        assert.match(await page.textContent('#tr-uitkomst'), /Starterslening.*Aangesloten.*Dyanix/s);
        await page.fill('#tr-zoek', 'wmo');
        assert.match(await page.textContent('#tr-uitkomst'), /WMO melding.*Niet aangesloten.*Kofax/s);
        await page.fill('#tr-zoek', 'hondenbelasting');
        assert.match(await page.textContent('#tr-uitkomst'), /Niet gevonden.*Kofax/s);
        await page.fill('#tr-zoek', 'verhuizing');
        assert.match(await page.textContent('#tr-uitkomst'), /Doorgeven verhuizing.*Aangesloten.*Balieprocessen.*Niet aangesloten.*Centric Burgerzaken/s);
        assert.ok(!/Balieprocessen[^]*Kofax/.test(await page.textContent('#tr-uitkomst')), 'geen onbevestigde route bij balieprocessen');
        await page.screenshot({ path: `${uit}/iphone-registratie.png`, fullPage: true });
        ok('Team Registratie: zoekhulp geeft Dyanix of Kofax, ook voor onbekend onderwerp');
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Versie, wijzigingen en update-melding
    {
        const { ctx, page } = await nieuw(wk, { ...iphone });
        let serverVersie = null;
        await ctx.route(/\/versie\.json/, route => serverVersie ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ versie: serverVersie }) }) : route.continue());
        await page.goto(basis + 'rol/beheer.html');
        await page.waitForSelector('#zs-versie');
        assert.equal(await page.locator('#zs-wijzigingen').count(), 0, 'eerste bezoek: geen scherm');
        assert.ok(await page.isHidden('#zs-update'));
        await page.evaluate(() => localStorage.setItem('zs-gezien-versie', '1.9.0'));
        await page.reload();
        await page.waitForSelector('#zs-wijzigingen');
        assert.match(await page.textContent('#zs-wijzigingen'), /Versie 3\.0\.1/);
        await page.screenshot({ path: `${uit}/iphone-wijzigingen.png` });
        await page.check('#zs-niet-meer');
        await page.keyboard.press('Escape');
        await page.evaluate(() => localStorage.setItem('zs-gezien-versie', '1.9.0'));
        await page.reload();
        await page.waitForSelector('#zs-versie');
        assert.equal(await page.locator('#zs-wijzigingen').count(), 0, 'niet meer tonen werkt');
        await page.click('#zs-versie');
        await page.waitForSelector('#zs-wijzigingen');
        await page.keyboard.press('Escape');
        serverVersie = '9.9.9';
        await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
        await page.reload();
        await page.waitForSelector('#zs-update:not([hidden])');
        await page.screenshot({ path: `${uit}/iphone-update.png` });
        ok('Versie: wijzigingen één keer na update, niet-meer-tonen, versieknop, bolletje bij nieuwe versie (geen vanzelf herladen)');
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
        await page.waitForSelector('.kt-rij');
        assert.ok(await page.isHidden('#kt-tabs'));
        for (const id of ['aanvullen', 'vragen', 'aanvragen', 'inzien', 'antwoord', 'brpstroom']) assert.ok(await page.isVisible('#lijn-' + id));
        const menuHoogte = await page.evaluate(() => document.querySelector('.zs-kop .zs-tabs').getBoundingClientRect().height);
        assert.ok(menuHoogte <= 61, 'menu in de kop bedekt de pagina niet');
        await page.screenshot({ path: `${uit}/desktop-${schema}.png`, fullPage: true });
        await page.locator('#lijn-aanvullen .kt-rij[data-station="dds"], #lijn-brpstroom .kt-rij[data-station="dds"]').first().evaluate(e => e.scrollIntoView({ block: 'center' }));
        await page.locator('#lijn-brpstroom .kt-rij[data-station="dds"]').click();
        await page.waitForSelector('#kt-paneel:not([hidden])');
        assert.match(await page.textContent('#kt-paneel'), /familie Duck/);
        await page.screenshot({ path: `${uit}/desktop-${schema}-paneel.png` });
        await page.goto(basis + 'koppelingen.html');
        await page.waitForSelector('.kp-cert');
        await page.screenshot({ path: `${uit}/desktop-${schema}-koppelingen.png`, fullPage: true });
        assert.deepEqual(fouten, []);
        await ctx.close();
    }
    ok('Desktop licht en donker: zes lijnen in drie kolommen, paneel rechts, koppelingen');
} finally {
    await ch.close();
    server.close();
}
console.log(`\n${n} routes groen`);
