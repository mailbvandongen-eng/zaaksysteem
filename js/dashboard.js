// Dashboard: per station een lampje voor productie en voor test.
(function () {
    'use strict';
    const S = KETEN_STATIONS;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tijd = d => new Date(d).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    const datum = d => new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
    const GROEPEN = [
        ['Inloggen en persoonsgegevens', ['digid', 'brp', 'gbav', 'dds']],
        ['Formulieren', ['website', 'simform', 'ediensten']],
        ['Zaaksysteem en afhandeling', ['rxe', 'centricbz', 'suite4sd', 'rxfront']],
        ['Post', ['dyanix', 'kofax', 'corsa']],
        ['Naar de inwoner', ['enableu', 'pip', 'mail']]
    ];
    const NAAM = { ok: 'Werkt', letop: 'Let op', storing: 'Storing', onbekend: 'Onbekend' };
    const OMG = {
        prod: { titel: 'Productie', uitleg: 'Openbare adressen, elk kwartier gemeten. Plus meldingen van beheer.' },
        test: { titel: 'Test', uitleg: 'Preproductie en de test-DigiD elk kwartier van buitenaf gemeten; de PIP-test via je browser (alleen binnen het netwerk van Westland); plus je eigen checks uit de ketentest.' }
    };
    let bronnen = { auto: null, intern: null, handmatig: null }, browser = {}, checks = {}, uitCache = false;
    let lampen = { prod: {}, test: {} };

    async function haal(url) {
        const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
        if (r.status === 404) return null;
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
    }
    async function laad() {
        const res = await Promise.allSettled([haal(KETEN_BRONNEN.auto), haal(KETEN_BRONNEN.intern), haal(KETEN_BRONNEN.handmatig)]);
        let cache = null;
        try { cache = JSON.parse(localStorage.getItem('kt-bronnen') || 'null'); } catch (e) { /* */ }
        const kies = (i, n) => res[i].status === 'fulfilled' ? res[i].value : (cache && cache[n]) || null;
        uitCache = res[0].status === 'rejected' && !!(cache && cache.auto);
        bronnen = { auto: kies(0, 'auto'), intern: kies(1, 'intern'), handmatig: kies(2, 'handmatig') };
        try { localStorage.setItem('kt-bronnen', JSON.stringify(bronnen)); } catch (e) { /* */ }
        teken();
    }

    function teken() {
        try { checks = JSON.parse(localStorage.getItem('kt-checks') || '{}') || {}; } catch (e) { checks = {}; }
        const nu = new Date();
        lampen.prod = bepaalLampjes(S, bronnen, nu, 'prod');
        lampen.test = bepaalLampjes(S, Object.assign({}, bronnen, { checks, browser }), nu, 'test');

        document.getElementById('db-omgevingen').innerHTML = ['prod', 'test'].map(o => {
            const { telling, problemen } = samenvatting(S, lampen[o]);
            let niveau = 'onbekend', titel = 'Nog niets gemeten';
            if (telling.storing) { niveau = 'storing'; titel = telling.storing === 1 ? '1 storing' : telling.storing + ' storingen'; }
            else if (telling.letop) { niveau = 'letop'; titel = telling.letop === 1 ? '1 station vraagt aandacht' : telling.letop + ' stations vragen aandacht'; }
            else if (telling.ok) { niveau = 'ok'; titel = 'Alles wat gemeten wordt, werkt'; }
            return `<section class="db-omgeving" data-omgeving="${o}">
                <div class="db-kop"><span class="kt-sein ${niveau}"></span><div><span class="db-label">${OMG[o].titel}</span><strong>${titel}</strong></div></div>
                <div class="db-tellers"><span><i class="kt-lamp ok"></i>${telling.ok}</span><span><i class="kt-lamp letop"></i>${telling.letop}</span><span><i class="kt-lamp storing"></i>${telling.storing}</span><span><i class="kt-lamp onbekend"></i>${telling.onbekend}</span></div>
                ${problemen.slice(0, 3).map(p => `<button class="db-probleem" data-station="${p.id}" data-omgeving="${o}"><i class="kt-lamp ${p.niveau}"></i><span><strong>${esc(p.naam)}</strong> ${esc(p.melding)}</span></button>`).join('')}
                <p class="klein">${OMG[o].uitleg}</p>
                ${o === 'test' ? '<a class="zs-knop licht" href="keten.html">Testomgeving nalopen</a>' : ''}
            </section>`;
        }).join('');

        document.getElementById('db-tabel').innerHTML = GROEPEN.map(([groep, ids]) => `
            <h3 class="zs-sectiekop">${esc(groep)}</h3>
            <div class="db-rijen">
                <div class="db-rij db-kopregel"><span></span><span>Productie</span><span>Test</span></div>
                ${ids.map(id => `<div class="db-rij">
                    <a class="db-naam" href="keten.html?station=${id}">${esc(S[id].naam)}${S[id].leverancier ? `<span class="klein">${esc(S[id].leverancier)}</span>` : ''}</a>
                    ${['prod', 'test'].map(o => { const l = lampen[o][id] || {}; return `<button class="db-cel" data-station="${id}" data-omgeving="${o}" aria-label="${esc(S[id].naam)} ${OMG[o].titel}: ${esc(l.melding || '')}"><i class="kt-lamp ${l.niveau}"></i><span>${esc(NAAM[l.niveau] || '')}</span></button>`; }).join('')}
                </div>`).join('')}
            </div>`).join('');

        document.querySelectorAll('.db-cel, .db-probleem').forEach(b => b.addEventListener('click', () => detail(b.dataset.station, b.dataset.omgeving)));
        const a = bronnen.auto;
        document.getElementById('db-tijd').textContent = (uitCache ? 'Laatst bekende stand. ' : '') + (a && a.gecontroleerd ? 'Laatste meting om ' + tijd(a.gecontroleerd) + '.' : '');
    }

    function detail(id, o) {
        const st = S[id], l = lampen[o][id] || {};
        let bron = '';
        if (l.bron === 'beheer') bron = 'Melding van beheer' + (l.sinds ? ', sinds ' + datum(l.sinds) : '');
        else if (l.bron === 'check') bron = 'Je eigen check om ' + tijd(l.check.tijd);
        else if (l.bron === 'automatisch') bron = 'Automatische meting om ' + tijd(l.gecontroleerd);
        else if (l.bron === 'intern') bron = 'Meetpunt gemeente om ' + tijd(l.gecontroleerd);
        else if (l.bron === 'browser') bron = 'Gecontroleerd door je browser om ' + tijd(l.gecontroleerd);
        const m = l.meting;
        const regels = [];
        if (m && m.url) regels.push(['Adres', new URL(m.url).hostname]);
        if (m && typeof m.http === 'number') regels.push(['Antwoord', String(m.http)]);
        if (m && m.certTot) regels.push(['Certificaat', 'geldig tot ' + datum(m.certTot) + (typeof m.certDagen === 'number' ? ' (' + m.certDagen + ' dagen)' : '')]);
        ZS.venster('db-detail', esc(st.naam) + ' · ' + OMG[o].titel, `
            <div class="db-detailkop"><span class="kt-sein ${l.niveau}"></span><div><strong>${NAAM[l.niveau] || ''}</strong><br>${esc(l.melding || '')}${bron ? `<br><span class="klein">${esc(bron)}</span>` : ''}</div></div>
            ${regels.length ? `<dl class="db-dl">${regels.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}
            <p>${esc(st.wat)}</p>
            ${st.check ? `<p class="klein"><strong>Werkt het niet?</strong> ${st.check.oorzaken.map((x, i) => 'ABCDE'[i] + ': ' + esc(x)).join(' ')}</p>` : ''}
            <p><a class="zs-knop licht" href="keten.html?station=${id}">Bekijk in de ketentest</a></p>`);
    }

    teken();
    laad();
    browserCheck(S).then(b => { browser = b; teken(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') laad(); });
    setInterval(() => { if (document.visibilityState === 'visible') laad(); }, 5 * 60 * 1000);
})();
