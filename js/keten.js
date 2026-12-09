// Ketens (beheer): per lijn de stations als stroomschema. Per station: wat het doet, waarmee het gekoppeld is, en waar je op let.
(function () {
    'use strict';

    const LIJN_SLEUTEL = 'kt-lijn';
    const RIJ_H = 72;
    const spoorX = t => 22 + t * 24;
    const NS = 'http://www.w3.org/2000/svg';

    const ICOON = {
        wissel: '<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>',
        uit: '<circle cx="9" cy="12" r="3"/><rect width="20" height="14" x="2" y="5" rx="7"/>'
    };

    const STATIONS = KETEN_STATIONS;
    const LIJNEN = KETEN_LIJNEN;
    const KOPP = typeof KOPPELINGEN !== 'undefined' ? KOPPELINGEN : [];
    const naamVan = id => (STATIONS[id] && STATIONS[id].naam) || ((typeof SYSTEMEN !== 'undefined' && SYSTEMEN.find(s => s.id === id)) || {}).naam || id;

    const lijnenPerStation = {};
    LIJNEN.forEach(l => l.knopen.forEach(k => { (lijnenPerStation[k.s] = lijnenPerStation[k.s] || new Set()).add(l.id); }));
    const isOverstap = id => lijnenPerStation[id] && lijnenPerStation[id].size > 1;

    const staat = { lijn: null };
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // ---------- Tabs ----------
    function tekenTabs() {
        const tabs = $('kt-tabs');
        tabs.innerHTML = LIJNEN.map(l => `<button class="kt-tab" role="tab" id="tab-${l.id}" aria-controls="lijn-${l.id}" aria-selected="${l.id === staat.lijn}" data-lijn="${l.id}" style="--lijn:${l.kleur}">
            <span class="streep"></span>${esc(l.naam)}</button>`).join('');
        tabs.querySelectorAll('.kt-tab').forEach(b => b.addEventListener('click', () => kiesLijn(b.dataset.lijn)));
    }

    function kiesLijn(id) {
        staat.lijn = id;
        try { localStorage.setItem(LIJN_SLEUTEL, id); } catch (e) { /* */ }
        history.replaceState(null, '', location.pathname + location.search + '#' + id);
        document.querySelectorAll('.kt-tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.lijn === id)));
        document.querySelectorAll('.kt-lijn').forEach(s => { s.hidden = s.dataset.lijn !== id; });
    }

    // ---------- Lijnen ----------
    function el(naam, attrs, ouder) {
        const e = document.createElementNS(NS, naam);
        for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
        if (ouder) ouder.appendChild(e);
        return e;
    }

    function spoorPad(a, b, buigBijBron) {
        const x1 = spoorX(a.t), y1 = a.r * RIJ_H + RIJ_H / 2, x2 = spoorX(b.t), y2 = b.r * RIJ_H + RIJ_H / 2;
        if (x1 === x2) return `M${x1} ${y1} L${x2} ${y2}`;
        const h = RIJ_H / 2;
        if (buigBijBron) return `M${x1} ${y1} C${x1} ${y1 + h / 2} ${x2} ${y1 + h / 2} ${x2} ${y1 + h} L${x2} ${y2}`;
        return `M${x1} ${y1} L${x1} ${y2 - h} C${x1} ${y2 - h / 2} ${x2} ${y2 - h / 2} ${x2} ${y2}`;
    }

    function tekenLijnen() {
        const houder = $('kt-lijnen');
        houder.innerHTML = '';
        for (const lijn of LIJNEN) houder.appendChild(tekenLijn(lijn));
        kiesLijn(staat.lijn);
    }

    function tekenLijn(lijn) {
        const knoop = Object.fromEntries(lijn.knopen.map(k => [k.s, k]));
        const maxT = Math.max(...lijn.knopen.map(k => k.t));
        const maxR = Math.max(...lijn.knopen.map(k => k.r));
        const inspring = spoorX(maxT) + 28;
        const uitgaand = {};
        lijn.verbindingen.forEach(([a]) => { uitgaand[a] = (uitgaand[a] || 0) + 1; });

        const sectie = document.createElement('section');
        sectie.className = 'kt-lijn';
        sectie.id = 'lijn-' + lijn.id;
        sectie.dataset.lijn = lijn.id;
        sectie.setAttribute('role', 'tabpanel');
        sectie.setAttribute('aria-labelledby', 'tab-' + lijn.id);
        sectie.style.setProperty('--lijn', lijn.kleur);
        sectie.innerHTML = `
            <div class="kt-lijn-kop"><h3>${esc(lijn.vraag || lijn.naam)}</h3></div>
            ${lijn.noot ? `<p class="kt-noot">${esc(lijn.noot)}</p>` : ''}
            <div class="kt-baan" style="--inspring:${inspring}px"></div>`;
        const baan = sectie.querySelector('.kt-baan');

        const svg = el('svg', { class: 'kt-sporen', width: inspring, height: (maxR + 1) * RIJ_H, 'aria-hidden': 'true' }, baan);
        for (const [a, b] of lijn.verbindingen)
            el('path', { class: 'kt-spoor', d: spoorPad(knoop[a], knoop[b], uitgaand[a] > 1), 'data-van': a, 'data-naar': b }, svg);
        for (const k of lijn.knopen) tekenStip(svg, k);

        for (const k of lijn.knopen) {
            const st = STATIONS[k.s];
            const delen = [st.leverancier, k.sub].filter(Boolean).join(' · ');
            const knop = document.createElement('button');
            knop.className = 'kt-rij';
            knop.dataset.station = k.s;
            knop.innerHTML = `<span class="naam">${esc(st.naam)}</span>${delen ? `<span class="sub">${esc(delen)}</span>` : ''}`;
            knop.addEventListener('click', () => openPaneel(k.s, lijn.id));
            baan.appendChild(knop);
        }

        return sectie;
    }

    // Neutrale stations: kanaal (klein), systeem (rond), koppeling (ruit), wissel (vierkant), overstap (dikke rand)
    function tekenStip(svg, k) {
        const st = STATIONS[k.s];
        const x = spoorX(k.t), y = k.r * RIJ_H + RIJ_H / 2;
        const g = el('g', { 'data-station': k.s }, svg);
        const rand = 'kt-stip-rand' + (isOverstap(k.s) ? ' overstap' : '');
        if (st.type === 'wissel') {
            el('rect', { x: x - 11, y: y - 11, width: 22, height: 22, rx: 6, class: rand + ' wissel' }, g);
            const ic = el('g', { transform: `translate(${x - 7} ${y - 7}) scale(.58)`, class: 'kt-wissel-icoon' }, g);
            ic.innerHTML = ICOON.wissel;
        } else if (st.type === 'kanaal' || st.type === 'mens') {
            el('circle', { cx: x, cy: y, r: 7, class: 'kt-stip-kanaal' }, g);
            el('circle', { cx: x, cy: y, r: 3, fill: '#fff' }, g);
        } else if (st.type === 'koppeling') {
            el('rect', { x: x - 9, y: y - 9, width: 18, height: 18, rx: 3, class: rand, transform: `rotate(45 ${x} ${y})` }, g);
        } else {
            el('circle', { cx: x, cy: y, r: isOverstap(k.s) ? 11.5 : 10, class: rand }, g);
        }
    }

    // ---------- Stationspaneel ----------
    let terugFocus = null;
    function openPaneel(id, lijnId) {
        terugFocus = document.activeElement;
        vulPaneel(id, lijnId);
        $('kt-achtergrond').hidden = false;
        $('kt-paneel').hidden = false;
        $('kt-sluit').focus();
    }
    function sluitPaneel() {
        $('kt-achtergrond').hidden = true;
        $('kt-paneel').hidden = true;
        if (terugFocus && terugFocus.focus) terugFocus.focus();
    }

    function vulPaneel(id, lijnId) {
        const st = STATIONS[id];
        const lijn = LIJNEN.find(x => x.id === lijnId) || LIJNEN.find(x => x.knopen.some(k => k.s === id));
        $('kt-paneel').style.setProperty('--lijn', lijn ? lijn.kleur : 'var(--primary)');
        const buren = [...new Set(KOPP.filter(k => k.van === id || k.naar === id).map(k => k.van === id ? k.naar : k.van))];
        $('kt-paneel-inhoud').innerHTML = `
            <h3 id="kt-paneel-naam">${esc(st.naam)}</h3>
            ${st.leverancier ? `<div class="lev">${esc(st.leverancier)}</div>` : ''}
            <p class="wat">${esc(st.wat)}</p>
            ${st.wissel ? `<dl class="kt-wissel">${st.wissel.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}
            ${buren.length ? `<h4 class="kt-kopje">Gekoppeld met</h4><div class="tags">${buren.map(b => `<span class="tag">${esc(naamVan(b))}</span>`).join('')}</div>` : ''}
            ${st.mis ? `<h4 class="kt-kopje">Let op</h4><ul class="kt-mis">${st.mis.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}`;
    }

    // ---------- Start ----------
    function start() {
        const uitHash = location.hash.replace('#', '');
        let bewaard = null;
        try { bewaard = localStorage.getItem(LIJN_SLEUTEL); } catch (e) { /* */ }
        staat.lijn = [uitHash, bewaard].find(x => LIJNEN.some(l => l.id === x)) || LIJNEN[0].id;

        $('kt-sluit').addEventListener('click', sluitPaneel);
        $('kt-achtergrond').addEventListener('click', sluitPaneel);
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('kt-paneel').hidden) sluitPaneel(); });

        tekenTabs();
        tekenLijnen();

        const gevraagd = new URLSearchParams(location.search).get('station');
        if (gevraagd && STATIONS[gevraagd]) {
            const lijn = LIJNEN.find(l => l.id === staat.lijn && l.knopen.some(k => k.s === gevraagd)) || LIJNEN.find(l => l.knopen.some(k => k.s === gevraagd));
            if (lijn) { kiesLijn(lijn.id); openPaneel(gevraagd, lijn.id); } else openPaneel(gevraagd);
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
