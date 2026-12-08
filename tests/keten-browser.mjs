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
        assert.match(await page.textContent('#kt-status-titel'), /Alle gemeten stations werken/, 'ketentest = test: certificaat van productie telt hier niet');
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
        for (const sel of ['.kt-tab', '.kt-rit-knop', '.kt-rij', '.zs-tabbalk .zs-tab', '.zs-zoekknop', '.kt-testinfo > summary']) {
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
        assert.match(await u.textContent(), /1 van 6 · Dyanix/);
        await u.locator('.kt-ja').click();
        assert.ok(await page.locator('#lijn-aanvullen g[data-station="dyanix"] circle.lamp-ok').count() > 0, 'Dyanix groen');
        for (const naam of ['Kofax', 'Corsa', 'Centrale PIP', 'Enable-U']) {
            assert.match(await u.textContent(), new RegExp('· ' + naam));
            await u.locator('.kt-ja').click();
        }
        assert.match(await u.textContent(), /6 van 6 · Rx.Enterprise/);
        await u.locator('.kt-nee').click();
        assert.match(await u.textContent(), /Waarschijnlijk A of B/);
        assert.match(await u.textContent(), /ZS-DMS/);
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${uit}/iphone-nalopen-nee.png` });
        await u.locator('.volgende').click();
        assert.match(await u.textContent(), /1 werkt niet/);
        assert.match(await u.textContent(), /5 werkt/);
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
        assert.match(w, /9 producten/); assert.match(w, /balieprocessen/); assert.match(w, /Dyanix/); assert.match(w, /brief/);
        await page.screenshot({ path: `${uit}/iphone-paneel-wissel.png` });
        await page.click('#kt-sluit');
        ok('Paneel: check met Ja/Nee, wissel met uitleg');

        await page.click('#kt-wis');
        assert.match(await page.textContent('#kt-status-titel'), /Alle gemeten stations werken/);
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

    // Testrit: de trein is je testzaak
    {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone, colorScheme: 'light' });
        await page.goto(basis + 'keten.html');
        await page.waitForSelector('#rit .rit-stap');
        assert.equal(await page.locator('#rit .rit-stap').count(), 9);
        assert.match(await page.textContent('#rit .rit-stap.nu'), /Formulier openen.*preproductie/s);
        const plek = () => page.$eval('#rit .rit-trein', e => e.style.transform);
        const begin = await plek();
        await page.screenshot({ path: `${uit}/iphone-testrit-start.png` });
        for (let i = 0; i < 3; i++) await page.click('#rit .rit-ja');
        await page.waitForTimeout(800);
        assert.notEqual(await plek(), begin, 'trein rijdt door');
        assert.equal(await page.locator('#rit .rit-stap.ok').count(), 3);
        assert.match(await page.textContent('#rit .rit-stap.nu'), /Versturen/);
        await page.click('#rit .rit-nee');
        assert.match(await page.textContent('#rit .rit-uitslag'), /gestopt bij station 4: Versturen/);
        assert.match(await page.textContent('#rit .rit-stap.storing'), /Waarschijnlijk A of B.*endpoint/s);
        assert.ok(await page.$eval('#rit .rit-trein', e => e.classList.contains('gestopt')));
        await page.waitForTimeout(800);
        await page.screenshot({ path: `${uit}/iphone-testrit-gestopt.png` });
        assert.match(await page.textContent('#kt-status-titel'), /Storing op 1 station/, 'Nee telt als check voor SIMform');
        await page.reload();
        await page.waitForSelector('#rit .rit-stap.storing');
        ok('Testrit: Ja → groen en door, Nee → trein stopt met oorzaken; blijft na herladen; telt mee als check');
        await page.click('#rit .rit-opnieuw');
        for (let i = 0; i < 6; i++) await page.click('#rit .rit-ja');
        assert.match(await page.textContent('#rit .rit-uitslag'), /aangekomen: alle 9 stations werken/);
        await page.waitForTimeout(800);
        await page.screenshot({ path: `${uit}/iphone-testrit-klaar.png` });
        await page.goto(basis + 'status.html');
        await page.waitForSelector('.db-cel[data-station="suite4sd"][data-omgeving="test"]');
        assert.match(await page.getAttribute('.db-cel[data-station="suite4sd"][data-omgeving="test"]', 'aria-label'), /Werkt/);
        assert.doesNotMatch(await page.getAttribute('.db-cel[data-station="suite4sd"][data-omgeving="prod"]', 'aria-label'), /Werkt/);
        await page.goto(basis + 'keten.html');
        await page.click('#rit .rit-nieuw');
        assert.equal(await page.locator('#rit .rit-stap.ok').count(), 0);
        ok('Testrit: helemaal aangekomen; dashboard toont het bij test, niet bij productie; nieuwe rit');
        await page.evaluate(() => localStorage.clear());
        assert.deepEqual(fouten, []);
        await ctx.close();
    }

    // Meerijden en DDS-storing
    {
        const { ctx, page } = await nieuw(wk, { ...iphone, colorScheme: 'dark' });
        await page.goto(basis + 'keten.html#aanvullen');
        await page.waitForSelector('.kt-tellers span');
        await page.click('#lijn-aanvullen .kt-rit-knop[data-rit="3"]');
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

    // Opbouw op elke pagina: kop, submenu, tabbalk onderin, niets valt over elkaar, geen zijwaarts scrollen
    {
        const { ctx, page, fouten } = await nieuw(wk, { ...iphone });
        const paginas = ['index.html', 'keten.html', 'status.html', 'storing.html', 'implementatie/omzetten.html', 'rol/beheer.html', 'rol/registratie.html', 'perspectief/behandelaar.html', 'perspectief/kcc.html', 'perspectief/aanvrager.html',
            'componenten/pip.html', 'implementatie/stappenplan.html', 'implementatie/7-vinkjes.html', 'componenten/systemen.html',
            'naslag/zaaktypen.html', 'naslag/begrippen.html'];
        for (const p of paginas) {
            await page.goto(basis + p);
            await page.waitForSelector('.zs-tabbalk');
            const m = await page.evaluate(() => {
                const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
                const kop = r('header.zs-kop'), sub = r('nav.zs-sub'), balk = r('nav.zs-tabbalk');
                const h2 = r('main h2');
                return { kop: kop.bottom, sub: sub ? [sub.top, sub.bottom] : null, balkTop: balk.top, vh: innerHeight, h2: h2 ? h2.top : null,
                    oud: document.querySelectorAll('body > header:not(.zs-kop)').length, actief: document.querySelectorAll('.zs-tabbalk .zs-tab.actief').length };
            });
            const onder = m.sub ? m.sub[1] : m.kop;
            if (m.sub) assert.ok(Math.abs(m.sub[0] - m.kop) < 1.5, `${p}: submenu direct onder kop`);
            assert.ok(m.h2 === null || m.h2 >= onder, `${p}: titel (${m.h2}) onder kop/submenu (${onder})`);
            assert.ok(m.balkTop > m.vh - 120, `${p}: tabbalk onderin (${m.balkTop})`);
            assert.equal(m.oud, 0, p + ': oude kop weg');
            assert.equal(m.actief, 1, p + ': één ingang actief');
            await geenOverloop(page);
        }
        ok('Alle 16 pagina\'s: kop, submenu, tabbalk onderin, niets overlapt');

        // Startpagina: inleiding, stand van zaken uit de gegevens, lijnen linken naar de ketentest
        await page.goto(basis + 'index.html');
        assert.match(await page.textContent('main h2'), /Zaakgericht werken/);
        assert.match(await page.textContent('#st-stand'), /22\s*zaaktypen aangesloten/);
        assert.match(await page.textContent('#st-stand'), /9\s*daarvan Burgerzaken/);
        assert.match(await page.textContent('#st-stand'), /Binnenkort live/);
        assert.equal(await page.locator('.st-lijn').count(), 6);
        assert.deepEqual(await page.$$eval('.zs-tabbalk .zs-tab span', e => e.map(x => x.textContent)), ['Start', 'Mijn rol', 'Aansluiten', 'Naslag', 'Status']);
        await page.screenshot({ path: `${uit}/iphone-start.png`, fullPage: true });
        await page.click('.st-lijn[href="keten.html#aanvragen"]');
        await page.waitForURL(/keten\.html#aanvragen/);
        assert.equal(await page.getAttribute('#tab-aanvragen', 'aria-selected'), 'true');
        assert.match(await page.textContent('main h2'), /Ketentest/);
        ok('Start: inleiding, stand van zaken, vier vragen → juiste lijn in de ketentest; Status achteraan');

        // Dashboard: productie en test naast elkaar
        await page.goto(basis + 'status.html');
        await page.waitForFunction(() => document.getElementById('db-tijd').textContent.includes('Laatste meting'));
        const prod = await page.textContent('.db-omgeving[data-omgeving="prod"]');
        const test = await page.textContent('.db-omgeving[data-omgeving="test"]');
        assert.match(prod, /1 station vraagt aandacht/); assert.match(prod, /Gemeentewestland\.nl/);
        assert.doesNotMatch(test, /Gemeentewestland\.nl/, 'certificaat productie niet bij test');
        await page.waitForFunction(() => document.querySelector('.db-cel[data-station="pip"][data-omgeving="test"]').getAttribute('aria-label').includes('netwerk van Westland'), null, { timeout: 15000 });
        await page.screenshot({ path: `${uit}/iphone-dashboard.png`, fullPage: true });
        await page.click('.db-cel[data-station="simform"][data-omgeving="test"]');
        await page.waitForSelector('#db-detail');
        assert.match(await page.textContent('#db-detail'), /alleen open binnen het netwerk/);
        assert.match(await page.textContent('#db-detail'), /preproductie/);
        await page.keyboard.press('Escape');
        ok('Dashboard: productie en test gescheiden, PIP-test via browser (buiten netwerk: grijs met uitleg), detail per lampje');

        // Storing zoeken
        await page.goto(basis + 'storing.html');
        await page.click('.sw-symptoom[data-id="pip"]');
        await page.waitForSelector('.sw-route');
        assert.equal(await page.locator('.sw-stap').count(), 4);
        assert.match(await page.textContent('.sw-route'), /Niks ingericht is niks zichtbaar/);
        assert.match(await page.textContent('.sw-route'), /Enable-U/);
        await page.screenshot({ path: `${uit}/iphone-storing.png`, fullPage: true });
        await page.goto(basis + 'storing.html?symptoom=scan');
        assert.match(await page.textContent('.sw-route'), /Dyanix.*Kofax/s);
        ok('Storing zoeken: symptoom → stations in volgorde met oorzaken; link met ?symptoom');

        // Wat verandert er (omzetten)
        await page.goto(basis + 'implementatie/omzetten.html');
        assert.match(await page.textContent('#om-telling'), /0 van 10/);
        await page.check('input[data-punt="werkvoorraad"]');
        await page.check('input[data-punt="bericht"]');
        await page.reload();
        assert.match(await page.textContent('#om-telling'), /2 van 10/);
        assert.match(await page.textContent('#aanvullen'), /balie → postkamer → Dyanix/);
        await page.screenshot({ path: `${uit}/iphone-omzetten.png`, fullPage: true });
        await page.click('#om-wis');
        assert.match(await page.textContent('#om-telling'), /0 van 10/);
        ok('Wat verandert er: 10 punten, vinkjes blijven na herladen, wissen');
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
        assert.match(await page.textContent('#zs-wijzigingen'), /Versie 2\.4\.0/);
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
        await page.waitForSelector('.kt-tellers span');
        assert.ok(await page.isHidden('#kt-tabs'));
        for (const id of ['aanvullen', 'vragen', 'aanvragen', 'inzien', 'antwoord', 'brpstroom']) assert.ok(await page.isVisible('#lijn-' + id));
        const menuHoogte = await page.evaluate(() => document.querySelector('.zs-kop .zs-tabs').getBoundingClientRect().height);
        assert.ok(menuHoogte <= 61, 'menu in de kop bedekt de pagina niet (' + menuHoogte + ')');
        await page.click('.zs-tab:has-text("Naslag")');
        await page.waitForURL(/systemen/);
        await page.click('.zs-sub a:has-text("Begrippen")');
        await page.waitForURL(/begrippen/);
        await page.goto(basis + 'keten.html');
        await page.waitForSelector('.kt-tellers span');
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
