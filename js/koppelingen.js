// Certificaten en koppelingen: gemeten adressen (productie en test) en de koppelingen in de keten.
(function () {
    'use strict';
    const S = KETEN_STATIONS;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const naamVan = id => (S[id] && S[id].naam) || (SYSTEMEN.find(s => s.id === id) || {}).naam || id;
    const datum = d => new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
    const tijd = d => new Date(d).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    const NAAM = { ok: 'In orde', letop: 'Let op', storing: 'Storing', onbekend: 'Onbekend' };
    const gemeten = id => S[id] && (S[id].url || S[id].testUrl);

    function certs(bronnen) {
        const nu = new Date();
        const rijen = [];
        for (const [omg, veld, label] of [['prod', 'url', 'Productie'], ['test', 'testUrl', 'Test']]) {
            const l = bepaalLampjes(S, bronnen, nu, omg);
            for (const [id, st] of Object.entries(S)) {
                if (!st[veld]) continue;
                const x = l[id] || {}, m = x.meting || {};
                rijen.push({ id, naam: st.naam, label, host: new URL(st[veld]).hostname, x, m });
            }
        }
        rijen.sort((a, b) => (a.m.certDagen ?? 9999) - (b.m.certDagen ?? 9999));
        document.getElementById('kp-certs').innerHTML = rijen.map(r => `
            <div class="kp-cert ${r.x.niveau}">
                <i class="kt-lamp ${r.x.niveau}"></i>
                <div class="kp-wie"><strong>${esc(r.naam)}</strong><span class="klein">${r.label} · ${esc(r.host)}</span></div>
                <div class="kp-geldig">${r.m.certTot ? `<strong>${typeof r.m.certDagen === 'number' ? r.m.certDagen + ' dagen' : ''}</strong><span class="klein">tot ${datum(r.m.certTot)}</span>` : '<span class="klein">nog geen meting</span>'}</div>
                <div class="kp-melding klein">${esc(r.x.niveau === 'ok' ? (r.label === 'Test' && r.m.http === 403 ? 'Server antwoordt; alleen open binnen het netwerk' : NAAM.ok) : r.x.melding)}</div>
            </div>`).join('');
        const a = bronnen.auto;
        document.getElementById('kp-tijd').textContent = a && a.gecontroleerd ? 'Laatste meting om ' + tijd(a.gecontroleerd) + '.' : '';
    }

    function lijst() {
        document.getElementById('kp-lijst').innerHTML = KOPPELINGEN.map(k => `
            <section class="zs-kaart kp-koppeling">
                <h3>${esc(naamVan(k.van))} <span aria-hidden="true">→</span> ${esc(naamVan(k.naar))}</h3>
                <span class="zs-label">${esc(k.via)}</span>
                <p>${esc(k.wat)}</p>
                <p class="kp-let"><strong>Waar het mis kan gaan</strong></p>
                <ul>${k.let.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
                <p class="klein">${gemeten(k.van) || gemeten(k.naar) ? 'Certificaat gemeten: zie hierboven.' : 'Alleen binnen het netwerk van de gemeente te meten.'}</p>
            </section>`).join('');
    }

    async function laad() {
        const haal = url => fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => undefined);
        let oud = null;
        try { oud = JSON.parse(localStorage.getItem('kt-bronnen') || 'null'); } catch (e) { /* */ }
        if (oud) certs(oud);
        const [auto, intern, handmatig] = await Promise.all([haal(KETEN_BRONNEN.auto), haal(KETEN_BRONNEN.intern), haal(KETEN_BRONNEN.handmatig)]);
        const b = { auto: auto === undefined ? oud && oud.auto : auto, intern: intern === undefined ? oud && oud.intern : intern, handmatig: handmatig === undefined ? oud && oud.handmatig : handmatig };
        try { localStorage.setItem('kt-bronnen', JSON.stringify(b)); } catch (e) { /* */ }
        certs(b);
    }

    lijst();
    certs({});
    laad();
})();
