#!/usr/bin/env node
// Controleert de stations van de ketenkaart: antwoordt het adres, hoe snel, en hoe lang is het certificaat nog geldig?
//
// Gebruik:
//   node tools/keten-check.mjs                       → stations uit js/keten-data.js: url (productie) en testUrl (test)
//   node tools/keten-check.mjs --config intern.json  → eigen lijst (meetpunt ICT), zie docs/meetpunt-ict.md
//   --out status.json                                → schrijf naar bestand in plaats van scherm
import tls from 'node:tls';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { KETEN_STATIONS } = require('../js/keten-data.js');

const TIMEOUT_MS = 15000;

function certInfo(url) {
    const u = new URL(url);
    if (u.protocol !== 'https:') return Promise.resolve({});
    return new Promise(resolve => {
        const sock = tls.connect({ host: u.hostname, port: Number(u.port) || 443, servername: u.hostname, rejectUnauthorized: false, timeout: TIMEOUT_MS }, () => {
            const c = sock.getPeerCertificate();
            const info = {};
            if (c && c.valid_to) {
                info.certTot = new Date(c.valid_to).toISOString();
                info.certDagen = Math.floor((new Date(c.valid_to) - Date.now()) / 86400000);
                info.certUitgever = (c.issuer && (c.issuer.O || c.issuer.CN)) || undefined;
            }
            if (!sock.authorized) info.certFout = String(sock.authorizationError || 'onbekend');
            sock.end();
            resolve(info);
        });
        sock.on('timeout', () => { sock.destroy(); resolve({}); });
        sock.on('error', () => resolve({}));
    });
}

async function httpInfo(url) {
    const start = Date.now();
    try {
        const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'user-agent': 'ketenkaart-controle/1.0' } });
        await res.arrayBuffer().catch(() => {});
        return { http: res.status, ms: Date.now() - start };
    } catch (e) {
        const oorzaak = (e.cause && (e.cause.code || e.cause.message)) || e.name || e.message;
        return { fout: e.name === 'TimeoutError' ? 'geen antwoord binnen ' + TIMEOUT_MS / 1000 + ' seconden' : String(oorzaak) };
    }
}

export async function meet(url) {
    let [cert, http] = await Promise.all([certInfo(url), httpInfo(url)]);
    if (http.fout) http = await httpInfo(url); // één keer opnieuw, tegen toevallige haperingen
    return Object.assign({ url }, http, cert);
}

async function main() {
    const args = process.argv.slice(2);
    const arg = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
    const meetAlles = async lijst => {
        const uit = {};
        await Promise.all(Object.entries(lijst).map(async ([id, url]) => { uit[id] = await meet(url); }));
        return uit;
    };
    let stations, test;
    if (arg('--config')) {
        // Meetpunt ICT: { "stationId": "https://..." } of { "stations": {..}, "test": {..} }
        const c = JSON.parse(fs.readFileSync(arg('--config'), 'utf8'));
        const plat = !c.stations && !c.test;
        stations = await meetAlles(plat ? c : (c.stations || {}));
        test = await meetAlles(plat ? {} : (c.test || {}));
    } else {
        const kies = veld => Object.fromEntries(Object.entries(KETEN_STATIONS).filter(([, s]) => s[veld]).map(([id, s]) => [id, s[veld]]));
        stations = await meetAlles(kies('url'));
        test = await meetAlles(kies('testUrl'));
    }
    const uit = JSON.stringify({ gecontroleerd: new Date().toISOString(), bron: arg('--bron') || 'github-actions', stations, test }, null, 2) + '\n';
    if (arg('--out')) fs.writeFileSync(arg('--out'), uit); else process.stdout.write(uit);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
