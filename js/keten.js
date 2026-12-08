// Ketenkaart: tekent de lijnen als spoorbaan, zet de lampjes en laat een treintje of papiertje meerijden.
(function () {
    'use strict';

    const BRONNEN = KETEN_BRONNEN;
    const CACHE_SLEUTEL = 'kt-bronnen';
    const LIJN_SLEUTEL = 'kt-lijn';
    const CHECK_SLEUTEL = 'kt-checks';
    const VERVERS_MS = 5 * 60 * 1000;

    const RIJ_H = 72;
    const spoorX = t => 22 + t * 24;
    const NS = 'http://www.w3.org/2000/svg';

    const ICOON = {
        trein: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
        papier: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
        telefoon: '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
        speel: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.996 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
        links: '<path d="m15 18-6-6 6-6"/>',
        nalopen: '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
        wissel: '<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>',
        aan: '<circle cx="15" cy="12" r="3"/><rect width="20" height="14" x="2" y="5" rx="7"/>',
        uit: '<circle cx="9" cy="12" r="3"/><rect width="20" height="14" x="2" y="5" rx="7"/>',
        ja: '<path d="M20 6 9 17l-5-5"/>',
        nee: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        rechts: '<path d="m9 18 6-6-6-6"/>'
    };
    const tokenIcoon = lijn => ({ aanvullen: ICOON.papier, antwoord: ICOON.papier, vragen: ICOON.telefoon })[lijn.id] || ICOON.trein;

    const STATIONS = KETEN_STATIONS;
    const LIJNEN = KETEN_LIJNEN;

    // Stations die op meer dan één lijn liggen, zijn overstapstations.
    const lijnenPerStation = {};
    LIJNEN.forEach(l => l.knopen.forEach(k => { (lijnenPerStation[k.s] = lijnenPerStation[k.s] || new Set()).add(l.id); }));
    const isOverstap = id => lijnenPerStation[id] && lijnenPerStation[id].size > 1;

    const staat = {
        bronnen: { auto: null, intern: null, handmatig: null },
        uitCache: false,
        opgehaald: null,
        lampjes: {},
        lijn: null,
        rit: {}, // lijnId → { rit: index, stap: index } of { nalopen: true, stap, nee: bool, klaar: bool }
        checks: {},
        browser: {}
    };

    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tijd = d => new Date(d).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    const datum = d => new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
    function geleden(d) {
        const min = Math.round((Date.now() - new Date(d)) / 60000);
        if (min < 1) return 'zojuist';
        if (min < 60) return min + ' min geleden';
        const u = Math.round(min / 60);
        if (u < 48) return u + ' uur geleden';
        return Math.round(u / 24) + ' dagen geleden';
    }

    // ---------- Eigen checks (op dit toestel) ----------
    function laadChecks() {
        try { staat.checks = JSON.parse(localStorage.getItem(CHECK_SLEUTEL) || '{}') || {}; } catch (e) { staat.checks = {}; }
    }
    function zetCheck(id, uitkomst) {
        staat.checks[id] = { uitkomst, tijd: new Date().toISOString() };
        try { localStorage.setItem(CHECK_SLEUTEL, JSON.stringify(staat.checks)); } catch (e) { /* */ }
    }
    function wisChecks() {
        staat.checks = {};
        try { localStorage.removeItem(CHECK_SLEUTEL); } catch (e) { /* */ }
        teken();
    }

    // ---------- Gegevens ophalen ----------
    async function haal(url) {
        const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
        if (r.status === 404) return null;
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
    }

    async function laad() {
        const res = await Promise.allSettled([haal(BRONNEN.auto), haal(BRONNEN.intern), haal(BRONNEN.handmatig)]);
        let cache = null;
        try { cache = JSON.parse(localStorage.getItem(CACHE_SLEUTEL) || 'null'); } catch (e) { /* leeg */ }
        const kies = (i, naam) => res[i].status === 'fulfilled' ? res[i].value : (cache && cache[naam]) || null;
        staat.uitCache = res[0].status === 'rejected' && !!(cache && cache.auto);
        staat.laadFout = res[0].status === 'rejected' && !staat.uitCache;
        staat.bronnen = { auto: kies(0, 'auto'), intern: kies(1, 'intern'), handmatig: kies(2, 'handmatig') };
        staat.opgehaald = Date.now();
        try { localStorage.setItem(CACHE_SLEUTEL, JSON.stringify(staat.bronnen)); } catch (e) { /* vol of privé */ }
        teken();
    }

    // ---------- Tekenen ----------
    function teken() {
        staat.lampjes = bepaalLampjes(STATIONS, Object.assign({}, staat.bronnen, { checks: staat.checks, browser: staat.browser }), new Date(), 'test');
        staat.hinder = hinderOveral(LIJNEN, staat.lampjes);
        tekenKop();
        tekenTabs();
        tekenLijnen();
        const open = $('kt-paneel').dataset.station;
        if (open && !$('kt-paneel').hidden) vulPaneel(open, $('kt-paneel').dataset.lijn);
    }

    function tekenKop() {
        const { telling, problemen } = samenvatting(STATIONS, staat.lampjes);
        const sein = $('kt-sein');
        let niveau = 'onbekend', titel = 'Nog niets nagelopen';
        if (telling.storing) { niveau = 'storing'; titel = telling.storing === 1 ? 'Storing op 1 station' : 'Storing op ' + telling.storing + ' stations'; }
        else if (telling.letop) { niveau = 'letop'; titel = telling.letop === 1 ? '1 station vraagt aandacht' : telling.letop + ' stations vragen aandacht'; }
        else if (telling.ok) { niveau = 'ok'; titel = 'Alle gemeten stations werken'; }
        if (staat.laadFout && !telling.storing && !telling.letop) { niveau = 'onbekend'; titel = 'Metingen konden niet worden geladen'; }
        sein.className = 'kt-sein ' + niveau;
        $('kt-status-titel').textContent = titel;

        $('kt-tellers').innerHTML = [
            ['ok', telling.ok, 'werken'], ['letop', telling.letop, 'let op'],
            ['storing', telling.storing, 'storing'], ['onbekend', telling.onbekend, 'nog niet nagelopen']
        ].map(([k, n, t]) => `<span><i class="kt-lamp ${k}"></i>${n} ${t}</span>`).join('');

        $('kt-problemen').innerHTML = problemen.map(p => `
            <button class="kt-probleem" data-station="${esc(p.id)}">
                <i class="kt-lamp ${p.niveau}"></i><span class="regels"><strong>${esc(p.naam)}</strong><span class="tekst">${esc(p.melding)}</span></span>
            </button>`).join('');
        $('kt-problemen').querySelectorAll('.kt-probleem').forEach(b => b.addEventListener('click', () => openPaneel(b.dataset.station)));

        const auto = staat.bronnen.auto;
        let t = '';
        if (auto && auto.gecontroleerd) t = 'Gecontroleerd om ' + tijd(auto.gecontroleerd) + ' (' + geleden(auto.gecontroleerd) + ')';
        if (staat.uitCache) t = 'Laatst bekende stand. ' + t;
        const aantalChecks = Object.keys(staat.checks).length;
        $('kt-tijd').innerHTML = esc(t) + (aantalChecks ? ` <button class="kt-wis" id="kt-wis">Mijn checks wissen (${aantalChecks})</button>` : '');
        if (aantalChecks) $('kt-wis').addEventListener('click', wisChecks);
    }

    function ergsteOpLijn(lijn) {
        let e = null;
        for (const k of lijn.knopen) {
            const n = staat.lampjes[k.s] && staat.lampjes[k.s].niveau;
            if (n === 'storing') return 'storing';
            if (n === 'letop') e = 'letop';
        }
        return e;
    }

    function tekenTabs() {
        const tabs = $('kt-tabs');
        tabs.innerHTML = LIJNEN.map(l => {
            const e = ergsteOpLijn(l);
            return `<button class="kt-tab" role="tab" id="tab-${l.id}" aria-controls="lijn-${l.id}" aria-selected="${l.id === staat.lijn}" data-lijn="${l.id}" style="--lijn:${l.kleur}">
                <span class="streep"></span>${esc(l.naam)}${e ? `<span class="stip ${e}" aria-label="${e === 'storing' ? 'storing' : 'let op'}"></span>` : ''}</button>`;
        }).join('');
        tabs.querySelectorAll('.kt-tab').forEach(b => b.addEventListener('click', () => kiesLijn(b.dataset.lijn)));
    }

    function kiesLijn(id) {
        staat.lijn = id;
        try { localStorage.setItem(LIJN_SLEUTEL, id); } catch (e) { /* */ }
        history.replaceState(null, '', location.pathname + location.search + '#' + id);
        document.querySelectorAll('.kt-tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.lijn === id)));
        document.querySelectorAll('.kt-lijn').forEach(s => { s.hidden = s.dataset.lijn !== id; });
    }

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
        for (const lijn of LIJNEN) if (staat.rit[lijn.id]) toonRit(lijn);
    }

    function tekenLijn(lijn) {
        const hinderLijn = hinderOpLijn(lijn, staat.lampjes);
        const hinder = staat.hinder;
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
            <div class="kt-ritten">${checkStations(lijn).length ? `<button class="kt-rit-knop nalopen" data-nalopen="1"><svg viewBox="0 0 24 24">${ICOON.nalopen}</svg>Nalopen</button>` : ''}${lijn.ritten.map((r, i) =>
                `<button class="kt-rit-knop" data-rit="${i}"><svg viewBox="0 0 24 24">${ICOON.speel}</svg>${esc(r.naam)}</button>`).join('')}</div>
            <div class="kt-baan" style="--inspring:${inspring}px"></div>
            <div class="kt-uitleg" hidden aria-live="polite"></div>
            ${lijn.opmerking === 'dds' ? testomgeving() : ''}`;
        const baan = sectie.querySelector('.kt-baan');

        const svg = el('svg', { class: 'kt-sporen', width: inspring, height: (maxR + 1) * RIJ_H, 'aria-hidden': 'true' }, baan);
        for (const [a, b] of lijn.verbindingen) {
            const gestremd = hinderLijn.has(b) || (staat.lampjes[a] && staat.lampjes[a].niveau === 'storing');
            el('path', { class: 'kt-spoor' + (gestremd ? ' gestremd' : ''), d: spoorPad(knoop[a], knoop[b], uitgaand[a] > 1), 'data-van': a, 'data-naar': b }, svg);
        }
        for (const k of lijn.knopen) tekenStip(svg, k);

        for (const k of lijn.knopen) {
            const st = STATIONS[k.s];
            const l = staat.lampjes[k.s] || {};
            const delen = [st.leverancier, k.sub].filter(Boolean).join(' · ');
            let melding = '';
            if (l.niveau === 'storing' || l.niveau === 'letop') melding = `<span class="melding ${l.niveau}">${esc(l.melding)}</span>`;
            else if (hinder.has(k.s)) melding = '<span class="melding hinder">Hinder door storing eerder op de lijn</span>';
            const knop = document.createElement('button');
            knop.className = 'kt-rij';
            knop.dataset.station = k.s;
            const lampTekst = l.niveau === 'geen' ? '' : ', ' + ({ ok: 'werkt', letop: 'let op', storing: 'storing', onbekend: 'nog niet nagelopen' }[l.niveau] || '');
            knop.setAttribute('aria-label', st.naam + lampTekst);
            knop.innerHTML = `<span class="naam">${esc(st.naam)}</span>${delen ? `<span class="sub">${esc(delen)}</span>` : ''}${melding}`;
            knop.addEventListener('click', () => openPaneel(k.s, lijn.id));
            baan.appendChild(knop);
        }

        const token = document.createElement('div');
        token.className = 'kt-token';
        token.hidden = true;
        token.innerHTML = `<svg viewBox="0 0 24 24">${tokenIcoon(lijn)}</svg>`;
        baan.appendChild(token);

        sectie.querySelectorAll('.kt-rit-knop').forEach(b => b.addEventListener('click', () => {
            const huidig = staat.rit[lijn.id];
            if (b.dataset.nalopen) {
                if (huidig && huidig.nalopen) { stopRit(lijn); return; }
                staat.rit[lijn.id] = { nalopen: true, stap: 0 };
            } else {
                const i = Number(b.dataset.rit);
                if (huidig && !huidig.nalopen && huidig.rit === i) { stopRit(lijn); return; }
                staat.rit[lijn.id] = { rit: i, stap: 0 };
            }
            toonRit(lijn);
        }));
        return sectie;
    }

    function tekenStip(svg, k) {
        const st = STATIONS[k.s];
        const l = staat.lampjes[k.s] || {};
        const x = spoorX(k.t), y = k.r * RIJ_H + RIJ_H / 2;
        const g = el('g', { 'data-station': k.s }, svg);
        if (l.niveau === 'geen' && st.type !== 'wissel') {
            el('circle', { cx: x, cy: y, r: 7, class: 'kt-stip-kanaal' }, g);
            el('circle', { cx: x, cy: y, r: 3, fill: '#fff' }, g);
            return;
        }
        if (st.type === 'wissel') {
            el('rect', { x: x - 11, y: y - 11, width: 22, height: 22, rx: 6, class: 'kt-stip-rand wissel' + (isOverstap(k.s) ? ' overstap' : '') }, g);
            const ic = el('g', { transform: `translate(${x - 7} ${y - 7}) scale(.58)`, class: 'kt-wissel-icoon' }, g);
            ic.innerHTML = ICOON.wissel;
            return;
        }
        const lamp = 'lamp-' + (l.niveau || 'onbekend');
        if (l.niveau && l.niveau !== 'onbekend') el('circle', { cx: x, cy: y, r: 16, class: 'kt-halo ' + lamp + ' ' + l.niveau }, g);
        const rand = 'kt-stip-rand' + (isOverstap(k.s) ? ' overstap' : '');
        if (st.type === 'koppeling') {
            el('rect', { x: x - 9, y: y - 9, width: 18, height: 18, rx: 3, class: rand, transform: `rotate(45 ${x} ${y})` }, g);
            el('circle', { cx: x, cy: y, r: 4.5, class: lamp }, g);
        } else {
            el('circle', { cx: x, cy: y, r: isOverstap(k.s) ? 11.5 : 10, class: rand }, g);
            el('circle', { cx: x, cy: y, r: isOverstap(k.s) ? 6.5 : 5.5, class: lamp }, g);
        }
    }

    // ---------- Meerijden en nalopen ----------
    function checkStations(lijn) {
        return lijn.knopen.slice().sort((x, y) => x.r - y.r).map(k => k.s).filter(id => STATIONS[id].check);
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

    function oorzakenLijst(st) {
        return `<ol class="kt-oorzaken">${st.check.oorzaken.map((o, i) => `<li><b>${'ABCDE'[i]}</b>${esc(o)}</li>`).join('')}</ol>`;
    }

    function plaatsToken(sectie, lijn, stationId, inRit) {
        const k = lijn.knopen.find(x => x.s === stationId);
        sectie.querySelectorAll('.kt-rij').forEach(b => {
            b.classList.toggle('gedimd', !inRit.has(b.dataset.station));
            b.classList.toggle('actief', b.dataset.station === stationId);
        });
        sectie.querySelectorAll('.kt-sporen > g').forEach(g => { g.style.opacity = inRit.has(g.dataset.station) ? '' : '.3'; });
        sectie.querySelectorAll('.kt-spoor').forEach(p => { p.style.opacity = inRit.has(p.dataset.van) && inRit.has(p.dataset.naar) ? '' : '.2'; });
        const token = sectie.querySelector('.kt-token');
        token.hidden = false;
        token.style.transform = `translate(${spoorX(k.t)}px, ${k.r * RIJ_H + RIJ_H / 2}px)`;
        const rij = sectie.querySelector(`.kt-rij[data-station="${stationId}"]`);
        if (rij && rij.scrollIntoView) {
            const box = rij.getBoundingClientRect();
            if (box.top < 110 || box.bottom > window.innerHeight - 230)
                rij.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
    }

    function toonRit(lijn) {
        const sectie = $('lijn-' + lijn.id);
        const r = staat.rit[lijn.id];
        if (!sectie || !r) return;
        const uitleg = sectie.querySelector('.kt-uitleg');
        uitleg.hidden = false;
        sectie.querySelectorAll('.kt-rit-knop').forEach(b => b.classList.toggle('actief',
            r.nalopen ? !!b.dataset.nalopen : (!b.dataset.nalopen && Number(b.dataset.rit) === r.rit)));
        if (r.nalopen) return toonNalopen(lijn, sectie, r, uitleg);

        const rit = lijn.ritten[r.rit];
        const [stationId, tekst] = rit.stops[r.stap];
        plaatsToken(sectie, lijn, stationId, new Set(rit.stops.map(x => x[0])));
        const laatste = r.stap === rit.stops.length - 1;
        uitleg.innerHTML = `
            <div class="stap">${esc(rit.naam)} · stap ${r.stap + 1} van ${rit.stops.length}</div>
            <p><strong>${esc(STATIONS[stationId].naam)}.</strong> ${esc(tekst)}</p>
            <div class="knoppen">
                <button class="vorige" aria-label="Vorige stap" ${r.stap === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24">${ICOON.links}</svg></button>
                <button class="volgende">${laatste ? 'Klaar' : 'Volgende'}${laatste ? '' : `<svg viewBox="0 0 24 24">${ICOON.rechts}</svg>`}</button>
            </div>`;
        uitleg.querySelector('.vorige').addEventListener('click', () => { r.stap--; toonRit(lijn); });
        uitleg.querySelector('.volgende').addEventListener('click', () => {
            if (laatste) { stopRit(lijn); return; }
            r.stap++; toonRit(lijn);
        });
    }

    function toonNalopen(lijn, sectie, r, uitleg) {
        const lijst = checkStations(lijn);
        if (r.klaar) {
            const uitkomst = lijst.map(id => staat.lampjes[id] && staat.lampjes[id].niveau);
            const goed = uitkomst.filter(n => n === 'ok').length;
            const fout = lijst.filter((id, i) => uitkomst[i] === 'storing');
            sectie.querySelectorAll('.kt-rij').forEach(b => b.classList.remove('gedimd', 'actief'));
            sectie.querySelectorAll('.kt-sporen > g, .kt-spoor').forEach(e => { e.style.opacity = ''; });
            sectie.querySelector('.kt-token').hidden = true;
            uitleg.innerHTML = `
                <div class="stap">Nalopen · klaar</div>
                <p class="kt-uitslag"><span><i class="kt-lamp ok"></i>${goed} werkt</span><span><i class="kt-lamp storing"></i>${fout.length} werkt niet</span></p>
                ${fout.length ? `<p>Werkt niet: ${fout.map(id => `<button class="kt-link" data-station="${id}">${esc(STATIONS[id].naam)}</button>`).join(', ')}</p>` : ''}
                <div class="knoppen"><button class="opnieuw">Opnieuw</button><button class="volgende">Sluiten</button></div>`;
            uitleg.querySelectorAll('.kt-link').forEach(b => b.addEventListener('click', () => openPaneel(b.dataset.station, lijn.id)));
            uitleg.querySelector('.opnieuw').addEventListener('click', () => { staat.rit[lijn.id] = { nalopen: true, stap: 0 }; toonRit(lijn); });
            uitleg.querySelector('.volgende').addEventListener('click', () => stopRit(lijn));
            return;
        }
        const id = lijst[r.stap];
        const st = STATIONS[id];
        plaatsToken(sectie, lijn, id, new Set(lijst));
        const volgende = () => { if (r.stap === lijst.length - 1) r.klaar = true; else r.stap++; r.nee = false; toonRit(lijn); };
        const meting = staat.lampjes[id] && staat.lampjes[id].bron === 'automatisch' && staat.lampjes[id].niveau !== 'ok'
            ? `<p class="kt-meting">Automatische meting: ${esc(staat.lampjes[id].melding)}</p>` : '';
        uitleg.innerHTML = `
            <div class="stap">Nalopen · ${r.stap + 1} van ${lijst.length} · ${esc(st.naam)}</div>
            <p class="kt-checkvraag">${esc(st.check.vraag)}</p>
            <p class="kt-test-tekst">${esc(st.check.test)}</p>
            ${meting}
            ${r.nee ? `<p class="kt-oorzaak-kop">Waarschijnlijk A of B:</p>${oorzakenLijst(st)}
                <div class="knoppen"><button class="vorige" aria-label="Vorige"><svg viewBox="0 0 24 24">${ICOON.links}</svg></button>
                <button class="volgende">${r.stap === lijst.length - 1 ? 'Klaar' : 'Volgende station'}</button></div>`
            : `<div class="knoppen">
                <button class="vorige" aria-label="Vorige" ${r.stap === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24">${ICOON.links}</svg></button>
                <button class="kt-nee"><svg viewBox="0 0 24 24">${ICOON.nee}</svg>Nee</button>
                <button class="kt-ja"><svg viewBox="0 0 24 24">${ICOON.ja}</svg>Ja, werkt</button></div>`}`;
        uitleg.querySelector('.vorige').addEventListener('click', () => {
            if (r.nee) r.nee = false; else if (r.stap > 0) r.stap--;
            toonRit(lijn);
        });
        if (r.nee) uitleg.querySelector('.volgende').addEventListener('click', volgende);
        else {
            uitleg.querySelector('.kt-ja').addEventListener('click', () => { zetCheck(id, 'ja'); herteken(); volgende(); });
            uitleg.querySelector('.kt-nee').addEventListener('click', () => { zetCheck(id, 'nee'); r.nee = true; herteken(); toonRit(lijn); });
        }
    }

    // Lampjes bijwerken zonder de lopende rit of het nalopen kwijt te raken.
    function herteken() {
        const y = window.scrollY;
        teken();
        window.scrollTo(0, y);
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

    // ---------- Detailpaneel ----------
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
        $('kt-paneel').dataset.station = '';
        if (terugFocus && terugFocus.focus) terugFocus.focus();
    }

    function vulPaneel(id, lijnId) {
        const st = STATIONS[id];
        const l = staat.lampjes[id] || {};
        const paneel = $('kt-paneel');
        paneel.dataset.station = id;
        paneel.dataset.lijn = lijnId || '';
        const lijn = LIJNEN.find(x => x.id === lijnId) || LIJNEN.find(x => x.knopen.some(k => k.s === id));
        paneel.style.setProperty('--lijn', lijn ? lijn.kleur : 'var(--primary)');

        const typeNaam = { systeem: 'Systeem', koppeling: 'Koppeling', kanaal: 'Kanaal', scanner: 'Scanner', mens: 'Werkplek', wissel: 'Wissel' }[st.type] || '';
        const lijnTags = LIJNEN.filter(x => x.knopen.some(k => k.s === id))
            .map(x => `<span class="tag lijn" style="background:${x.kleur}">${esc(x.naam)}</span>`).join('');

        let lampblok = '';
        if (l.niveau !== 'geen') {
            const titel = { ok: 'Werkt', letop: 'Let op', storing: 'Werkt niet', onbekend: 'Nog niet nagelopen' }[l.niveau] || 'Nog niet nagelopen';
            let bron = '';
            if (l.bron === 'beheer') bron = 'Melding van beheer' + (l.sinds ? ', sinds ' + datum(l.sinds) : '');
            else if (l.bron === 'check') bron = 'Zelf gecheckt om ' + tijd(l.check.tijd);
            else if (l.bron === 'automatisch' && l.gecontroleerd) bron = 'Automatische meting om ' + tijd(l.gecontroleerd);
            else if (l.bron === 'intern' && l.gecontroleerd) bron = 'Meetpunt gemeente om ' + tijd(l.gecontroleerd);
            else if (l.bron === 'browser' && l.gecontroleerd) bron = 'Gecontroleerd door je browser om ' + tijd(l.gecontroleerd);
            const toonMelding = l.melding && l.melding !== titel && l.bron !== 'check';
            lampblok = `<div class="lampblok"><span class="kt-sein ${l.niveau || 'onbekend'}"></span>
                <div><strong>${titel}</strong>${toonMelding ? esc(l.melding) : ''}${bron ? `<br><small>${esc(bron)}</small>` : ''}</div></div>`;
        }

        const hinderTekst = staat.hinder && staat.hinder.has(id) && l.niveau !== 'storing'
            ? '<p class="wat"><strong>Let op:</strong> een station vóór dit station werkt niet. Daardoor komt hier misschien niets aan.</p>' : '';

        let checkblok = '';
        if (st.check) {
            checkblok = `<div class="kt-check">
                <p class="kt-checkvraag">${esc(st.check.vraag)}</p>
                <p class="kt-test-tekst">${esc(st.check.test)}</p>
                <div class="knoppen"><button class="kt-nee" data-uitkomst="nee"><svg viewBox="0 0 24 24">${ICOON.nee}</svg>Nee</button>
                    <button class="kt-ja" data-uitkomst="ja"><svg viewBox="0 0 24 24">${ICOON.ja}</svg>Ja, werkt</button></div>
                <p class="kt-oorzaak-kop">Werkt het niet? Waarschijnlijk A of B:</p>
                ${oorzakenLijst(st)}
            </div>`;
        }
        const wisselblok = st.wissel ? `<dl class="kt-wissel">${st.wissel.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '';
        const extra = st.extra ? `<p class="wat kt-extra">${esc(st.extra)}</p>` : '';

        const m = l.meting;
        let meting = '';
        if (m) {
            const regels = [];
            if (m.url) regels.push(['Adres', esc(new URL(m.url).hostname)]);
            if (typeof m.http === 'number') regels.push(['Antwoord', m.http + (m.http < 400 ? ' (in orde)' : m.http < 500 ? ' (server antwoordt)' : ' (fout)')]);
            if (typeof m.ms === 'number') regels.push(['Reactietijd', (m.ms / 1000).toFixed(1).replace('.', ',') + ' seconde']);
            if (m.certTot) regels.push(['Certificaat', 'geldig tot ' + datum(m.certTot) + (typeof m.certDagen === 'number' ? ' (' + m.certDagen + ' dagen)' : '')]);
            if (m.certUitgever) regels.push(['Uitgever', esc(m.certUitgever)]);
            meting = `<h4 class="kt-kopje">Automatische meting</h4><dl>${regels.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
        }

        $('kt-paneel-inhoud').innerHTML = `
            <h3 id="kt-paneel-naam">${esc(st.naam)}</h3>
            ${st.leverancier ? `<div class="lev">${esc(st.leverancier)}</div>` : ''}
            <div class="tags">${typeNaam ? `<span class="tag">${typeNaam}</span>` : ''}${isOverstap(id) ? '<span class="tag">Overstap</span>' : ''}${lijnTags}</div>
            ${lampblok}
            ${hinderTekst}
            <p class="wat">${esc(st.wat)}</p>
            ${wisselblok}
            ${extra}
            ${checkblok}
            ${meting}`;
        $('kt-paneel-inhoud').querySelectorAll('.kt-check button').forEach(b => b.addEventListener('click', () => {
            zetCheck(id, b.dataset.uitkomst);
            herteken();
        }));
    }

    // ---------- Testgegevens ----------
    function tekenTestinfo() {
        const h = $('kt-testinfo');
        if (!h || typeof KETEN_TESTINFO === 'undefined') return;
        const T = KETEN_TESTINFO;
        const link = ([naam, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(naam)}</a>`;
        h.innerHTML = `
            <summary>Testomgeving: formulieren, PIP en testpersonen</summary>
            <div class="inhoud">
                <p class="klein">Deze adressen werken alleen binnen het netwerk van Westland.</p>
                <dl>
                    <dt>Formulieren (preproductie)</dt><dd>${T.formulieren.map(link).join('<br>')}</dd>
                    ${T.digid ? `<dt>Inloggen</dt><dd>${link(T.digid)}</dd>` : ''}
                    <dt>PIP</dt><dd>${link(T.pip)}</dd>
                    <dt>Testpersonen</dt><dd>${esc(T.personen)}</dd>
                    <dt>Let op</dt><dd>Gooi je testpersonen weg in Burgerzaken-test terwijl de koppeling test-DDS aan staat, dan verdwijnen ze uit alle gekoppelde testsystemen.</dd>
                </dl>
                <p class="kt-kopje">Bevindingen</p>
                <ul>${T.bevindingen.map(([d, t]) => `<li><span class="klein">${datum(d)}:</span> ${esc(t)}</li>`).join('')}</ul>
            </div>`;
    }

    // ---------- Start ----------
    function start() {
        const uitHash = location.hash.replace('#', '');
        let bewaard = null;
        try { bewaard = localStorage.getItem(LIJN_SLEUTEL); } catch (e) { /* */ }
        staat.lijn = [uitHash, bewaard].find(x => LIJNEN.some(l => l.id === x)) || LIJNEN[0].id;

        laadChecks();
        $('kt-sluit').addEventListener('click', sluitPaneel);
        $('kt-achtergrond').addEventListener('click', sluitPaneel);
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('kt-paneel').hidden) sluitPaneel(); });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && Date.now() - (staat.opgehaald || 0) > 60000) laad();
        });
        setInterval(() => { if (document.visibilityState === 'visible') laad(); }, VERVERS_MS);

        // Voor de testrit (js/testrit.js): checks delen, zodat lampjes en dashboard meelopen
        window.KT = { zetCheck: (id, u) => { zetCheck(id, u); herteken(); }, ICOON };

        teken();
        laad();
        browserCheck(STATIONS).then(b => { staat.browser = b; herteken(); });
        tekenTestinfo();

        // Link vanuit zoeken of naslag: ?station=rxe opent dat station
        const gevraagd = new URLSearchParams(location.search).get('station');
        if (gevraagd && STATIONS[gevraagd]) {
            const lijn = LIJNEN.find(l => l.id === staat.lijn && l.knopen.some(k => k.s === gevraagd)) || LIJNEN.find(l => l.knopen.some(k => k.s === gevraagd));
            if (lijn) { kiesLijn(lijn.id); openPaneel(gevraagd, lijn.id); }
            else openPaneel(gevraagd);
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
