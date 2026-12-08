#!/usr/bin/env node
// Maakt js/zoekindex.js: per kop (h2-h4) op de tekstpagina's de titel, tekst en een anker.
// Koppen zonder id krijgen er een (de pagina wordt dan bijgewerkt). Draaien na elke tekstwijziging:
//   node tools/zoekindex.mjs
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PAGINAS = [
    ['perspectief/behandelaar.html', 'Behandelaar'], ['perspectief/kcc.html', 'KCC'], ['perspectief/aanvrager.html', 'Inwoner'],
    ['componenten/pip.html', 'PIP'], ['implementatie/stappenplan.html', 'Stappenplan'], ['implementatie/7-vinkjes.html', 'Ketenafstemming'],
    ['rol/beheer.html', 'Beheer en keyusers'], ['rol/registratie.html', 'Team Registratie'], ['implementatie/omzetten.html', 'Wat verandert er']
];
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tekst = h => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu, '').replace(/\s+/g, ' ').trim();
const uit = [];
for (const [pad, naam] of PAGINAS) {
    const f = path.join(root, pad);
    let html = fs.readFileSync(f, 'utf8');
    const gebruikt = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
    html = html.replace(/<(h[2-4])((?:\s[^>]*)?)>([\s\S]*?)<\/\1>/g, (m, tag, attrs, inh) => {
        if (/\sid="/.test(attrs)) return m;
        let id = norm(tekst(inh)).slice(0, 50) || 'kop';
        let n = id, i = 2;
        while (gebruikt.has(n)) n = id + '-' + i++;
        gebruikt.add(n);
        return `<${tag}${attrs} id="${n}">${inh}</${tag}>`;
    });
    fs.writeFileSync(f, html);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const delen = main.split(/(?=<h[2-4][\s>])/);
    for (const d of delen) {
        const m = d.match(/^<h[2-4][^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h[2-4]>/);
        if (!m) continue;
        const titel = tekst(m[2]);
        const rest = tekst(d.slice(m[0].length)).slice(0, 600);
        if (titel) uit.push({ pagina: naam, pad, anker: m[1], titel, tekst: rest });
    }
}
fs.writeFileSync(path.join(root, 'js/zoekindex.js'), '// Gemaakt door tools/zoekindex.mjs — niet met de hand bewerken.\nconst ZOEK_PAGINAS = ' + JSON.stringify(uit, null, 0).replace(/\},\{/g, '},\n{') + ';\nif (typeof module !== \'undefined\') module.exports = { ZOEK_PAGINAS };\n');
console.log(uit.length, 'koppen in de zoekindex');
