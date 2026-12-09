// Gedeelde opbouw van elke pagina: kop met zoeken, vier ingangen (tabbalk op telefoon), submenu,
// voettekst met versie, wijzigingen-scherm en update-melding.
// Elke pagina heeft: <body data-sectie="..." data-pagina="..."> en <div id="zs-kop"></div> bovenaan de body,
// direct gevolgd door <script src="(../)js/site.js"></script>.
(function () {
    'use strict';

    const VERSIE = '3.0.2';
    const script = document.currentScript;
    const BASIS = new URL('..', script.src).href; // map van de site
    const url = p => new URL(p, BASIS).href;

    const ICOON = {
        start: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        architectuur: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
        keten: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
        rol: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
        aansluiten: '<path d="M12 22v-5"/><path d="M15 8V2"/><path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"/><path d="M9 8V2"/>',
        naslag: '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
        zoek: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
        sluit: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        nieuw: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>'
    };
    const svg = (naam, cls) => `<svg viewBox="0 0 24 24" class="${cls || ''}" aria-hidden="true">${ICOON[naam]}</svg>`;

    const SECTIES = [
        { id: 'start', naam: 'Start', paginas: [['start', 'index.html', 'Start']] },
        { id: 'rol', naam: 'Mijn rol', paginas: [
            ['beheer', 'rol/beheer.html', 'Beheer en keyusers'],
            ['registratie', 'rol/registratie.html', 'Team Registratie'],
            ['behandelaar', 'perspectief/behandelaar.html', 'Behandelaar'],
            ['kcc', 'perspectief/kcc.html', 'KCC'],
            ['inwoner', 'perspectief/aanvrager.html', 'Inwoner'],
            ['pip', 'componenten/pip.html', 'PIP']] },
        { id: 'architectuur', naam: 'Architectuur', paginas: [
            ['kaart', 'keten.html', 'Ketenkaart'],
            ['koppelingen', 'koppelingen.html', 'Certificaten en koppelingen']] },
        { id: 'aansluiten', naam: 'Aansluiten', paginas: [
            ['omzetten', 'implementatie/omzetten.html', 'Wat verandert er'],
            ['stappenplan', 'implementatie/stappenplan.html', 'Stappenplan'],
            ['ketenafstemming', 'implementatie/7-vinkjes.html', 'Ketenafstemming']] },
        { id: 'naslag', naam: 'Naslag', paginas: [
            ['systemen', 'componenten/systemen.html', 'Systemen'],
            ['zaaktypen', 'naslag/zaaktypen.html', 'Zaaktypen'],
            ['begrippen', 'naslag/begrippen.html', 'Begrippen']] }
    ];

    const body = document.body;
    const sectieId = body.dataset.sectie || 'start';
    const paginaId = body.dataset.pagina || '';
    const sectie = SECTIES.find(s => s.id === sectieId) || SECTIES[0];
    body.classList.add('zs');
    if (sectie.paginas.length > 1) body.classList.add('zs-met-sub');

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // ---------- Kop, tabs en submenu ----------
    const tabs = SECTIES.map(s => `<a class="zs-tab${s.id === sectieId ? ' actief' : ''}" href="${url(s.paginas[0][1])}"${s.id === sectieId ? ' aria-current="page"' : ''}>${svg(s.id)}<span>${s.naam}</span></a>`).join('');
    const kop = document.createElement('header');
    kop.className = 'zs-kop';
    kop.innerHTML = `
        <a class="zs-logo" href="${url('index.html')}" aria-label="Naar de startpagina">
            <img src="https://www.gemeentewestland.nl/fileadmin/Gemeente_Westland/site_assets/logowestland.svg" alt="Gemeente Westland">
        </a>
        <span class="zs-titel">Zaaksysteem-keten</span>
        <nav class="zs-tabs" aria-label="Hoofdmenu">${tabs}</nav>
        <button class="zs-update" id="zs-update" hidden>${svg('nieuw')}<span>Nieuwe versie · bijwerken</span></button>
        <button class="zs-zoekknop" id="zs-zoekknop" aria-label="Zoeken">${svg('zoek')}<span>Zoeken</span></button>`;

    const sub = document.createElement('nav');
    sub.className = 'zs-sub';
    sub.setAttribute('aria-label', sectie.naam);
    sub.innerHTML = sectie.paginas.length > 1 ? `<div class="zs-sub-binnen">${sectie.paginas.map(([id, p, naam]) =>
        `<a href="${url(p)}" class="${id === paginaId ? 'actief' : ''}"${id === paginaId ? ' aria-current="page"' : ''}>${naam}</a>`).join('')}</div>` : '';

    const balk = document.createElement('nav');
    balk.className = 'zs-tabbalk';
    balk.setAttribute('aria-label', 'Hoofdmenu');
    balk.innerHTML = tabs;

    const plek = document.getElementById('zs-kop');
    const houder = plek || body.firstChild;
    body.insertBefore(kop, houder);
    if (sectie.paginas.length > 1) body.insertBefore(sub, houder);
    body.appendChild(balk);
    if (plek) plek.remove();
    // Oude kop en menu (van vóór 2.0) weghalen als ze er nog staan
    document.querySelectorAll('body > header:not(.zs-kop), body > nav:not(.zs-sub):not(.zs-tabbalk)').forEach(e => e.remove());
    const actiefSub = sub.querySelector('a.actief');
    if (actiefSub) requestAnimationFrame(() => actiefSub.scrollIntoView({ inline: 'center', block: 'nearest' }));

    // ---------- Voettekst met versie ----------
    function maakVoet() {
        let voet = document.querySelector('footer');
        if (!voet) { voet = document.createElement('footer'); body.insertBefore(voet, balk); }
        voet.className = 'zs-voet';
        voet.innerHTML = `<span>Zaaksysteem-keten · Gemeente Westland</span>
            <button class="zs-versie" id="zs-versie" aria-label="Versie ${VERSIE}, bekijk wat er nieuw is">versie ${VERSIE}</button>`;
        document.getElementById('zs-versie').addEventListener('click', () => toonWijzigingen(false));
    }

    // ---------- Wijzigingen ----------
    function laadScript(pad) {
        return new Promise((ok, fout) => {
            const s = document.createElement('script');
            s.src = url(pad) + '?v=' + VERSIE;
            s.onload = ok; s.onerror = fout;
            document.head.appendChild(s);
        });
    }
    const maanden = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
    const datumTekst = d => { const x = new Date(d + 'T00:00:00'); return x.getDate() + ' ' + maanden[x.getMonth()] + ' ' + x.getFullYear(); };

    function venster(id, titel, inhoud) {
        let v = document.getElementById(id);
        if (v) v.remove();
        v = document.createElement('div');
        v.id = id;
        v.className = 'zs-venster';
        v.innerHTML = `<div class="zs-venster-achter"></div>
            <div class="zs-venster-paneel" role="dialog" aria-modal="true" aria-labelledby="${id}-titel">
                <button class="zs-venster-sluit" aria-label="Sluiten">${svg('sluit')}</button>
                <h2 id="${id}-titel">${titel}</h2>${inhoud}</div>`;
        body.appendChild(v);
        const terug = document.activeElement;
        const sluit = () => { v.remove(); document.removeEventListener('keydown', toets); if (terug && terug.focus) terug.focus(); };
        const toets = e => { if (e.key === 'Escape') sluit(); };
        v.querySelector('.zs-venster-achter').addEventListener('click', sluit);
        v.querySelector('.zs-venster-sluit').addEventListener('click', sluit);
        document.addEventListener('keydown', toets);
        v.querySelector('.zs-venster-sluit').focus();
        return { v, sluit };
    }

    async function toonWijzigingen(automatisch) {
        if (typeof changelog === 'undefined') { try { await laadScript('js/changelog.js'); } catch (e) { return; } }
        const lijst = changelog.map((e, i) => `
            <section class="zs-wijz${i === 0 ? ' nieuwste' : ''}">
                <h3>${e.versie ? 'Versie ' + esc(e.versie) + ' · ' : ''}${datumTekst(e.datum)}</h3>
                <ul>${e.wijzigingen.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
            </section>`).join('');
        const { v, sluit } = venster('zs-wijzigingen', 'Wat is er nieuw', `${lijst}
            ${automatisch ? '<label class="zs-niet-meer"><input type="checkbox" id="zs-niet-meer"> Niet meer automatisch tonen</label>' : ''}`);
        try { localStorage.setItem('zs-gezien-versie', VERSIE); } catch (e) { /* */ }
        const vink = v.querySelector('#zs-niet-meer');
        if (vink) vink.addEventListener('change', () => { try { localStorage.setItem('zs-wijzigingen-uit', vink.checked ? '1' : ''); } catch (e) { /* */ } });
        return sluit;
    }

    function naUpdate() {
        let gezien = null, uit = null;
        try { gezien = localStorage.getItem('zs-gezien-versie'); uit = localStorage.getItem('zs-wijzigingen-uit'); } catch (e) { return; }
        if (gezien === VERSIE) return;
        if (!gezien || uit === '1') { try { localStorage.setItem('zs-gezien-versie', VERSIE); } catch (e) { /* */ } return; }
        toonWijzigingen(true);
    }

    // ---------- Update-melding (nooit vanzelf herladen) ----------
    let laatsteCheck = 0;
    async function checkUpdate() {
        laatsteCheck = Date.now();
        try {
            const r = await fetch(url('versie.json') + '?t=' + Date.now(), { cache: 'no-store' });
            if (!r.ok) return;
            const { versie } = await r.json();
            const knop = document.getElementById('zs-update');
            if (versie && versie !== VERSIE) knop.hidden = false;
        } catch (e) { /* offline: niets doen */ }
    }
    document.getElementById('zs-update').addEventListener('click', () => location.reload());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - laatsteCheck > 60000) checkUpdate(); });
    setInterval(checkUpdate, 30 * 60 * 1000);

    // ---------- Zoeken ----------
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    let index = null;

    async function bouwIndex() {
        if (index) return index;
        const nodig = [
            ['ZOEK_PAGINAS', 'js/zoekindex.js'], ['SYSTEMEN', 'js/data-systemen.js'], ['ZAAKTYPEN', 'js/data-zaaktypen.js'],
            ['BEGRIPPEN', 'js/data-begrippen.js'], ['KETEN_STATIONS', 'js/keten-data.js'], ['KOPPELINGEN', 'js/data-koppelingen.js']];
        for (const [glob, pad] of nodig) if (typeof window[glob] === 'undefined' && !hasGlobal(glob)) { try { await laadScript(pad); } catch (e) { /* overslaan */ } }
        const g = n => (typeof window[n] !== 'undefined' ? window[n] : globalVan(n));
        const items = [];
        const S = g('KETEN_STATIONS') || {};
        for (const [id, st] of Object.entries(S)) items.push({ soort: 'Station', titel: st.naam, tekst: [st.leverancier, st.wat, (st.mis || []).join(' ')].filter(Boolean).join(' · '), href: url('keten.html') + '?station=' + id });
        for (const s of g('SYSTEMEN') || []) items.push({ soort: 'Systeem', titel: s.naam, tekst: [s.leverancier, s.wat, (s.punten || []).join(', '), s.koppeling].filter(Boolean).join(' · '), href: url('componenten/systemen.html') + '#sys-' + s.id });
        const statusNaam = { live: 'aangesloten', gepland: 'gepland', niet: 'niet aangesloten' };
        for (const z of g('ZAAKTYPEN') || []) items.push({ soort: 'Zaaktype', titel: z.naam, tekst: [z.domein, statusNaam[z.status], z.toelichting].filter(Boolean).join(' · '), href: url('naslag/zaaktypen.html') + '?zoek=' + encodeURIComponent(z.naam) });
        for (const f of g('PIP_FILTER') || []) items.push({ soort: 'Zichtbaar op PIP', titel: f.code + ' ' + f.naam, tekst: f.documenttypen.map(d => d[0] + ' ' + d[1]).join(', '), href: url('naslag/zaaktypen.html') + '?zoek=' + encodeURIComponent(f.code) + '#pip' });
        for (const k of g('KOPPELINGEN') || []) {
            const nm = id => (S[id] && S[id].naam) || id;
            items.push({ soort: 'Koppeling', titel: nm(k.van) + ' → ' + nm(k.naar), tekst: [k.via, k.wat, k.let.join(' ')].join(' · '), href: url('koppelingen.html') + '#koppelingen' });
        }
        for (const [b, u] of g('BEGRIPPEN') || []) items.push({ soort: 'Begrip', titel: b, tekst: u, href: url('naslag/begrippen.html') + '#' + slug(b) });
        for (const p of g('ZOEK_PAGINAS') || []) items.push({ soort: p.pagina, titel: p.titel, tekst: p.tekst, href: url(p.pad) + (p.anker ? '#' + p.anker : '') });
        items.forEach(i => { i.nt = norm(i.titel); i.nx = norm(i.tekst); });
        index = items;
        return items;
    }
    // const-variabelen uit klassieke scripts staan niet op window; via een functie ophalen.
    function globalVan(n) { try { return Function('return typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined')(); } catch (e) { return undefined; } }
    function hasGlobal(n) { return typeof globalVan(n) !== 'undefined'; }
    function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

    function zoek(vraag) {
        const termen = norm(vraag).split(/\s+/).filter(Boolean);
        if (!termen.length) return [];
        const uit = [];
        for (const i of index) {
            let score = 0, ok = true;
            for (const t of termen) {
                if (i.nt.includes(t)) score += i.nt.startsWith(t) ? 6 : 4;
                else if (i.nx.includes(t)) score += 1;
                else { ok = false; break; }
            }
            if (ok) uit.push([score + (i.nt === termen.join(' ') ? 10 : 0), i]);
        }
        return uit.sort((a, b) => b[0] - a[0]).slice(0, 40).map(x => x[1]);
    }

    function knip(tekst, termen) {
        const n = norm(tekst);
        let pos = -1;
        for (const t of termen) { pos = n.indexOf(t); if (pos >= 0) break; }
        const start = Math.max(0, pos - 50);
        let stuk = tekst.slice(start, start + 150);
        if (start > 0) stuk = '…' + stuk;
        if (start + 150 < tekst.length) stuk += '…';
        let html = esc(stuk);
        for (const t of termen) if (t.length > 1) html = html.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
        return html;
    }

    async function openZoeken() {
        const { v } = venster('zs-zoeken', 'Zoeken', `
            <input type="search" id="zs-zoekveld" class="zs-zoekveld" placeholder="Bijvoorbeeld uittreksel, Kofax of FAT" autocomplete="off" enterkeyhint="search" aria-label="Zoeken op de site">
            <div id="zs-resultaten" class="zs-resultaten" aria-live="polite"></div>`);
        v.classList.add('zs-zoekvenster');
        const veld = v.querySelector('#zs-zoekveld');
        const res = v.querySelector('#zs-resultaten');
        veld.focus();
        res.innerHTML = '<p class="zs-leeg">Laden…</p>';
        await bouwIndex();
        const toon = () => {
            const q = veld.value.trim();
            if (!q) { res.innerHTML = '<p class="zs-leeg">Zoek in de ketenkaart, koppelingen, systemen, zaaktypen, documenttypen, begrippen en alle pagina\'s.</p>'; return; }
            const termen = norm(q).split(/\s+/).filter(Boolean);
            const r = zoek(q);
            res.innerHTML = r.length ? r.map(i => `
                <a class="zs-resultaat" href="${esc(i.href)}">
                    <span class="zs-soort">${esc(i.soort)}</span>
                    <strong>${knip(i.titel, termen)}</strong>
                    ${i.tekst ? `<span class="zs-fragment">${knip(i.tekst, termen)}</span>` : ''}
                </a>`).join('') : '<p class="zs-leeg">Niets gevonden.</p>';
        };
        veld.addEventListener('input', toon);
        toon();
    }
    document.getElementById('zs-zoekknop').addEventListener('click', openZoeken);
    document.addEventListener('keydown', e => {
        if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openZoeken(); }
    });

    // Na het laden van de rest van de pagina
    function start() {
        maakVoet();
        naUpdate();
        checkUpdate();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

    window.ZS = { VERSIE, url, openZoeken, toonWijzigingen, venster, slug, esc };
})();
