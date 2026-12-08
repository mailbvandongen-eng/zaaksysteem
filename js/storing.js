// Storingswijzer: kies een symptoom, zie de stations in volgorde met lampje (productie en test) en oorzaken.
(function () {
    'use strict';
    const S = KETEN_STATIONS;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const NAAM = { ok: 'werkt', letop: 'let op', storing: 'storing', onbekend: 'onbekend' };
    let lampen = { prod: {}, test: {} };
    let gekozen = new URLSearchParams(location.search).get('symptoom') || '';

    function lampjes() {
        let bronnen = null, checks = {};
        try { bronnen = JSON.parse(localStorage.getItem('kt-bronnen') || 'null'); checks = JSON.parse(localStorage.getItem('kt-checks') || '{}') || {}; } catch (e) { /* */ }
        lampen.prod = bepaalLampjes(S, bronnen || {}, new Date(), 'prod');
        lampen.test = bepaalLampjes(S, Object.assign({}, bronnen || {}, { checks }), new Date(), 'test');
    }

    function lijst() {
        document.getElementById('sw-lijst').innerHTML = STORINGEN.map(s =>
            `<button class="sw-symptoom${s.id === gekozen ? ' actief' : ''}" data-id="${s.id}" aria-pressed="${s.id === gekozen}">${esc(s.titel)}</button>`).join('');
        document.querySelectorAll('.sw-symptoom').forEach(b => b.addEventListener('click', () => {
            gekozen = gekozen === b.dataset.id ? '' : b.dataset.id;
            history.replaceState(null, '', gekozen ? '?symptoom=' + gekozen : location.pathname);
            lijst(); route(true);
        }));
    }

    function route(scroll) {
        const h = document.getElementById('sw-route');
        const s = STORINGEN.find(x => x.id === gekozen);
        if (!s) { h.innerHTML = ''; return; }
        const lijn = KETEN_LIJNEN.find(l => l.id === s.lijn);
        h.innerHTML = `
            <section class="sw-route" style="--lijn:${lijn ? lijn.kleur : 'var(--primary)'}">
                <h3>${esc(s.titel)}</h3>
                ${s.eerst ? `<p class="sw-eerst"><strong>Eerst:</strong> ${esc(s.eerst)}</p>` : ''}
                <ol class="sw-stappen">${s.stations.map((id, i) => {
                    const st = S[id];
                    const lp = lampen.prod[id] || {}, lt = lampen.test[id] || {};
                    return `<li class="sw-stap">
                        <div class="sw-stapkop"><span class="sw-nr">${i + 1}</span><strong>${esc(st.naam)}</strong>
                            <span class="sw-lampen"><span title="Productie: ${esc(lp.melding)}"><i class="kt-lamp ${lp.niveau}"></i>P</span><span title="Test: ${esc(lt.melding)}"><i class="kt-lamp ${lt.niveau}"></i>T</span></span></div>
                        ${st.check ? `<p class="sw-vraag">${esc(st.check.vraag)} <span class="klein">${esc(st.check.test)}</span></p>
                        <ol class="kt-oorzaken sw-oorzaken">${st.check.oorzaken.map((o, j) => `<li><b>${'ABCDE'[j]}</b>${esc(o)}</li>`).join('')}</ol>` : `<p class="klein">${esc(st.wat)}</p>`}
                        <a class="nl-spoorlink" href="keten.html?station=${id}">Bekijk in de ketentest</a>
                    </li>`; }).join('')}</ol>
                <p class="klein">P = productie, T = test. Lampjes uit het <a href="status.html">dashboard</a>.</p>
            </section>`;
        if (scroll) h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }

    lampjes(); lijst(); route(false);

    // Verse metingen ophalen (zelfde bronnen als het dashboard)
    const haal = url => fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => undefined);
    Promise.all([haal(KETEN_BRONNEN.auto), haal(KETEN_BRONNEN.intern), haal(KETEN_BRONNEN.handmatig)]).then(([auto, intern, handmatig]) => {
        let oud = null;
        try { oud = JSON.parse(localStorage.getItem('kt-bronnen') || 'null'); } catch (e) { /* */ }
        const b = { auto: auto === undefined ? oud && oud.auto : auto, intern: intern === undefined ? oud && oud.intern : intern, handmatig: handmatig === undefined ? oud && oud.handmatig : handmatig };
        try { localStorage.setItem('kt-bronnen', JSON.stringify(b)); } catch (e) { /* */ }
        lampjes(); route(false);
    });
})();
