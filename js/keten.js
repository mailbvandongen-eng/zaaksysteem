// Ketenkaart (architectuur): de keten als spoorkaart. Lijnen per vraag van de inwoner,
// stations per systeem, de wissel "zaaktype aangesloten?", en "Rijd mee" als uitleg.
// Per station: wat het doet, met welke systemen het gekoppeld is, en waar het mis kan gaan.
(function () {
    'use strict';

    const LIJN_SLEUTEL = 'kt-lijn';
    const RIJ_H = 72;
    const spoorX = t => 22 + t * 24;
    const NS = 'http://www.w3.org/2000/svg';

    const ICOON = {
        trein: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
        papier: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
        telefoon: '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
        speel: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.996 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
        links: '<path d="m15 18-6-6 6-6"/>',
        rechts: '<path d="m9 18 6-6-6-6"/>',
        wissel: '<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>',
        aan: '<circle cx="15" cy="12" r="3"/><rect width="20" height="14" x="2" y="5" rx="7"/>',
        uit: '<circle cx="9" cy="12" r="3"/><rect width="20" height="14" x="2" y="5" rx="7"/>'
    };
    const tokenIcoon = lijn => ({ aanvullen: ICOON.papier, antwoord: ICOON.papier, vragen: ICOON.telefoon })[lijn.id] || ICOON.trein;

    const STATIONS = KETEN_STATIONS;
    const LIJNEN = KETEN_LIJNEN;
    const KOPP = typeof KOPPELINGEN !== 'undefined' ? KOPPELINGEN : [];
    const naamVan = id => (STATIONS[id] && STATIONS[id].naam) || ((typeof SYSTEMEN !== 'undefined' && SYSTEMEN.find(s => s.id === id)) || {}).naam || id;

    const lijnenPerStation = {};
    LIJNEN.forEach(l => l.knopen.forEach(k => { (lijnenPerStation[k.s] = lijnenPerStation[k.s] || new Set()).add(l.id); }));
    const isOverstap = id => lijnenPerStation[id] && lijnenPerStation[id].size > 1;

    const staat = { lijn: null, rit: {} };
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

    function testomgeving() {
        return `<div class="kt-test">
            <h4>Testomgeving Burgerzaken</h4>
            <p>Burgerzaken-test levert gegevens aan de BRP, en dus aan DDS. Wat gebeurt er als je de familie Duck weggooit?</p>
            <div class="kt-test-rij"><svg viewBox="0 0 24 24" class="aan">${ICOON.aan}</svg>
                <div><strong>Koppeling test-DDS aan</strong>DDS maakt alle gekoppelde testdatabases leeg waar de Ducks in staan.</div></div>
            <div class="kt-test-rij"><svg viewBox="0 0 24 24" class="uit">${ICOON.uit}</svg>
                <div><strong>Koppeling test-DDS uit</strong>De andere testsystemen blijven onaangeroerd.</div></div>
        </div>`;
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
            <div class="kt-lijn-kop"><h3>${esc(lijn.naam)}</h3><span class="kt-vraag">${esc(lijn.vraag || '')}</span></div>
            <div class="kt-ritten">${lijn.ritten.map((r, i) =>
                `<button class="kt-rit-knop" data-rit="${i}"><svg viewBox="0 0 24 24">${ICOON.speel}</svg>${esc(r.naam)}</button>`).join('')}</div>
            <div class="kt-baan" style="--inspring:${inspring}px"></div>
            <div class="kt-uitleg" hidden aria-live="polite"></div>
            ${lijn.opmerking === 'dds' ? testomgeving() : ''}`;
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

        const token = document.createElement('div');
        token.className = 'kt-token';
        token.hidden = true;
        token.innerHTML = `<svg viewBox="0 0 24 24">${tokenIcoon(lijn)}</svg>`;
        baan.appendChild(token);

        sectie.querySelectorAll('.kt-rit-knop').forEach(b => b.addEventListener('click', () => {
            const i = Number(b.dataset.rit);
            const huidig = staat.rit[lijn.id];
            if (huidig && huidig.rit === i) { stopRit(lijn); return; }
            staat.rit[lijn.id] = { rit: i, stap: 0 };
            toonRit(lijn);
        }));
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

    // ---------- Rijd mee (uitleg) ----------
    function toonRit(lijn) {
        const sectie = $('lijn-' + lijn.id);
        const r = staat.rit[lijn.id];
        if (!sectie || !r) return;
        const rit = lijn.ritten[r.rit];
        const [stationId, tekst] = rit.stops[r.stap];
        const k = lijn.knopen.find(x => x.s === stationId);
        const inRit = new Set(rit.stops.map(s => s[0]));

        sectie.querySelectorAll('.kt-rit-knop').forEach(b => b.classList.toggle('actief', Number(b.dataset.rit) === r.rit));
        sectie.querySelectorAll('.kt-rij').forEach(b => {
            b.classList.toggle('gedimd', !inRit.has(b.dataset.station));
            b.classList.toggle('actief', b.dataset.station === stationId);
        });
        sectie.querySelectorAll('.kt-sporen > g').forEach(g => { g.style.opacity = inRit.has(g.dataset.station) ? '' : '.3'; });
        sectie.querySelectorAll('.kt-spoor').forEach(p => { p.style.opacity = inRit.has(p.dataset.van) && inRit.has(p.dataset.naar) ? '' : '.2'; });
        const token = sectie.querySelector('.kt-token');
        token.hidden = false;
        token.style.transform = `translate(${spoorX(k.t)}px, ${k.r * RIJ_H + RIJ_H / 2}px)`;

        const uitleg = sectie.querySelector('.kt-uitleg');
        const laatste = r.stap === rit.stops.length - 1;
        uitleg.hidden = false;
        uitleg.innerHTML = `
            <div class="stap">${esc(rit.naam)} · stap ${r.stap + 1} van ${rit.stops.length}</div>
            <p><strong>${esc(STATIONS[stationId].naam)}.</strong> ${esc(tekst)}</p>
            <div class="knoppen">
                <button class="vorige" aria-label="Vorige stap" ${r.stap === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24">${ICOON.links}</svg></button>
                <button class="volgende">${laatste ? 'Klaar' : 'Volgende'}${laatste ? '' : `<svg viewBox="0 0 24 24">${ICOON.rechts}</svg>`}</button>
            </div>`;
        uitleg.querySelector('.vorige').addEventListener('click', () => { r.stap--; toonRit(lijn); });
        uitleg.querySelector('.volgende').addEventListener('click', () => { if (laatste) stopRit(lijn); else { r.stap++; toonRit(lijn); } });
        const rij = sectie.querySelector(`.kt-rij[data-station="${stationId}"]`);
        if (rij && r.stap > 0) {
            const box = rij.getBoundingClientRect();
            if (box.top < 110 || box.bottom > window.innerHeight - 230) rij.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
    }

    function stopRit(lijn) {
        delete staat.rit[lijn.id];
        const sectie = $('lijn-' + lijn.id);
        sectie.querySelectorAll('.kt-rit-knop').forEach(b => b.classList.remove('actief'));
        sectie.querySelectorAll('.kt-rij').forEach(b => b.classList.remove('gedimd', 'actief'));
        sectie.querySelectorAll('.kt-sporen > g, .kt-spoor').forEach(e => { e.style.opacity = ''; });
        sectie.querySelector('.kt-token').hidden = true;
        sectie.querySelector('.kt-uitleg').hidden = true;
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
        const paneel = $('kt-paneel');
        const lijn = LIJNEN.find(x => x.id === lijnId) || LIJNEN.find(x => x.knopen.some(k => k.s === id));
        paneel.style.setProperty('--lijn', lijn ? lijn.kleur : 'var(--primary)');

        const typeNaam = { systeem: 'Systeem', koppeling: 'Koppeling', kanaal: 'Kanaal', scanner: 'Scanner', mens: 'Werkplek', wissel: 'Wissel' }[st.type] || '';
        const lijnTags = LIJNEN.filter(x => x.knopen.some(k => k.s === id))
            .map(x => `<span class="tag lijn" style="background:${x.kleur}">${esc(x.naam)}</span>`).join('');
        const kopp = KOPP.filter(k => k.van === id || k.naar === id);
        const koppBlok = kopp.length ? `<h4 class="kt-kopje">Koppelingen</h4><ul class="kt-kopp">${kopp.map(k =>
            `<li><strong>${esc(naamVan(k.van))} → ${esc(naamVan(k.naar))}</strong><span class="klein">${esc(k.via)}</span></li>`).join('')}</ul>` : '';
        const mis = st.mis ? `<h4 class="kt-kopje">Waar het mis kan gaan</h4><ul class="kt-mis">${st.mis.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : '';
        const wisselblok = st.wissel ? `<dl class="kt-wissel">${st.wissel.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '';
        const naslag = typeof SYSTEMEN !== 'undefined' && SYSTEMEN.some(s => s.id === id)
            ? `<a class="kt-link-knop" href="componenten/systemen.html#sys-${esc(id)}">Meer in Naslag</a>` : '';

        $('kt-paneel-inhoud').innerHTML = `
            <h3 id="kt-paneel-naam">${esc(st.naam)}</h3>
            ${st.leverancier ? `<div class="lev">${esc(st.leverancier)}</div>` : ''}
            <div class="tags">${typeNaam ? `<span class="tag">${typeNaam}</span>` : ''}${isOverstap(id) ? '<span class="tag">Overstap</span>' : ''}${lijnTags}</div>
            <p class="wat">${esc(st.wat)}</p>
            ${wisselblok}
            ${st.extra ? `<p class="wat kt-extra">${esc(st.extra)}</p>` : ''}
            ${koppBlok}
            ${mis}
            <p class="kt-paneel-links"><a class="kt-link-knop" href="koppelingen.html">Certificaten en koppelingen</a>${naslag}</p>`;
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
