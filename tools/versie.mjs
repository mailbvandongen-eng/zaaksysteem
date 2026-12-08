#!/usr/bin/env node
// Zet de versie op alle plekken gelijk: js/site.js (VERSIE), versie.json en ?v= achter css/js in alle pagina's.
// Gebruik: node tools/versie.mjs 2.0.1   (zonder getal: controleert alleen of alles gelijk is)
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const siteJs = path.join(root, 'js/site.js');
const huidig = fs.readFileSync(siteJs, 'utf8').match(/const VERSIE = '([^']+)'/)[1];
const nieuw = process.argv[2] || huidig;
if (!/^\d+\.\d+\.\d+$/.test(nieuw)) { console.error('Geen geldige versie: ' + nieuw); process.exit(1); }
const htmls = [];
(function zoek(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (f.name.startsWith('.') || f.name === 'node_modules' || f.name === 'tests') continue;
    const p = path.join(d, f.name);
    if (f.isDirectory()) zoek(p); else if (f.name.endsWith('.html')) htmls.push(p);
} })(root);
let fout = 0;
for (const f of htmls) {
    const s = fs.readFileSync(f, 'utf8');
    const t = s.replace(/((?:src|href)="(?:\.\.\/)?(?:js|css)\/[a-z0-9-]+\.(?:js|css))(\?v=[^"]*)?"/g, `$1?v=${nieuw}"`);
    if (t !== s) { if (process.argv[2]) fs.writeFileSync(f, t); else { fout++; console.log('ongelijk: ' + path.relative(root, f)); } }
}
if (process.argv[2]) {
    fs.writeFileSync(siteJs, fs.readFileSync(siteJs, 'utf8').replace(/const VERSIE = '[^']+'/, `const VERSIE = '${nieuw}'`));
    fs.writeFileSync(path.join(root, 'versie.json'), JSON.stringify({ versie: nieuw }) + '\n');
    console.log('versie ' + nieuw + ' gezet in ' + htmls.length + ' pagina\'s');
} else {
    const vj = JSON.parse(fs.readFileSync(path.join(root, 'versie.json'), 'utf8')).versie;
    if (vj !== huidig) { fout++; console.log('versie.json ' + vj + ' ≠ site.js ' + huidig); }
    console.log(fout ? fout + ' fouten' : 'alles op versie ' + huidig); process.exit(fout ? 1 : 0);
}
