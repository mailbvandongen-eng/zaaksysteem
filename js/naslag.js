// Naslag: bouwt Systemen, Zaaktypen, Begrippen en de live-lijst op Ketenafstemming op uit de gegevensbestanden.
(function () {
    'use strict';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const $ = id => document.getElementById(id);
    const pagina = document.body.dataset.pagina;
    const pre = location.pathname.split('/').length > 2 && /\/(naslag|componenten|implementatie|perspectief|rol)\//.test(location.pathname) ? '../' : '';
    const STATUS = { live: ['live', 'Aangesloten'], gepland: ['gepland', 'Gepland'], niet: ['niet', 'Niet aangesloten'] };
    const heeft = n => { try { return Function('return typeof ' + n + ' !== "undefined"')(); } catch (e) { return false; } };
    const systeemNaam = id => (heeft('SYSTEMEN') && (SYSTEMEN.find(s => s.id === id) || {}).naam) || '';

    function chips(houder, opties, gekozen, kies) {
        houder.innerHTML = opties.map(([waarde, naam]) => `<button class="zs-chip" aria-pressed="${waarde === gekozen}" data-w="${esc(waarde)}">${esc(naam)}</button>`).join('');
        houder.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
            houder.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            kies(b.dataset.w);
        }));
    }

    // ---------- Zaaktypen ----------
    function zaaktypen() {
        const q0 = new URLSearchParams(location.search).get('zoek') || '';
        const zoek = $('nl-zoek');
        zoek.value = q0;
        let domein = '', status = '';
        chips($('nl-domein'), [['', 'Alle domeinen'], ...ZAAKTYPE_DOMEINEN.map(d => [d, d])], '', w => { domein = w; toon(); });
        chips($('nl-status'), [['', 'Alles'], ['live', 'Aangesloten'], ['gepland', 'Gepland'], ['niet', 'Niet aangesloten']], '', w => { status = w; toon(); });
        zoek.addEventListener('input', toon);

        function toon() {
            const q = norm(zoek.value.trim());
            const lijst = ZAAKTYPEN.filter(z => (!domein || z.domein === domein) && (!status || z.status === status)
                && (!q || norm([z.naam, z.domein, z.toelichting, z.zoekwoorden, systeemNaam(z.systeem)].join(' ')).includes(q)));
            const live = ZAAKTYPEN.filter(z => z.status === 'live').length;
            $('nl-telling').textContent = `${lijst.length} van ${ZAAKTYPEN.length} zaaktypen · ${live} aangesloten`;
            $('nl-lijst').innerHTML = ZAAKTYPE_DOMEINEN.map(d => {
                const deel = lijst.filter(z => z.domein === d);
                if (!deel.length) return '';
                return `<h3 class="zs-sectiekop">${esc(d)}</h3><div class="nl-rijen">${deel.map(z => `
                    <div class="nl-rij">
                        <div><strong>${esc(z.naam)}</strong>${z.toelichting ? `<span class="klein">${esc(z.toelichting)}</span>` : ''}</div>
                        <div class="nl-meta">${z.systeem ? `<span class="klein">${esc(systeemNaam(z.systeem) || z.systeem)}</span>` : ''}<span class="zs-label ${STATUS[z.status][0]}">${STATUS[z.status][1]}</span></div>
                    </div>`).join('')}</div>`;
            }).join('') || '<p class="klein">Geen zaaktypen gevonden.</p>';

            const pip = PIP_FILTER.filter(f => !q || norm(f.code + ' ' + f.naam + ' ' + f.documenttypen.flat().join(' ')).includes(q));
            $('nl-pip').innerHTML = pip.map(f => `
                <details class="zs-uitklap"${q && pip.length <= 3 ? ' open' : ''}>
                    <summary><code>${esc(f.code)}</code><span class="nl-pipnaam">${esc(f.naam)}<span class="klein">${f.documenttypen.length} documenttypen</span></span></summary>
                    <div class="inhoud"><ul class="nl-docs">${f.documenttypen.map(([n, c]) => `<li>${esc(n)} <code>${esc(c)}</code></li>`).join('')}</ul></div>
                </details>`).join('') || '<p class="klein">Geen documenttypen gevonden.</p>';
        }
        toon();
        if (location.hash === '#pip') setTimeout(() => $('pip').scrollIntoView(), 50);
    }

    // ---------- Begrippen ----------
    function begrippen() {
        const zoek = $('nl-zoek');
        const lijst = BEGRIPPEN.slice().sort((a, b) => a[0].localeCompare(b[0], 'nl'));
        function toon() {
            const q = norm(zoek.value.trim());
            const deel = lijst.filter(([b, u]) => !q || norm(b + ' ' + u).includes(q));
            $('nl-begrippen').innerHTML = deel.map(([b, u]) => `
                <div class="zs-kaart nl-begrip" id="${slug(b)}"><h3>${esc(b)}</h3><p>${esc(u)}</p></div>`).join('') || '<p class="klein">Geen begrip gevonden.</p>';
        }
        zoek.addEventListener('input', toon);
        toon();
        if (location.hash) { const e = document.getElementById(location.hash.slice(1)); if (e) { e.classList.add('nl-licht'); setTimeout(() => e.scrollIntoView({ block: 'center' }), 50); } }
    }

    // ---------- Systemen ----------
    function systemen() {
        const zoek = $('nl-zoek');
        let cat = '';
        chips($('nl-cat'), [['', 'Alles'], ...SYSTEEM_CATEGORIEEN.filter(c => SYSTEMEN.some(s => s.categorie === c)).map(c => [c, c])], '', w => { cat = w; toon(); });
        const opSpoor = id => heeft('KETEN_STATIONS') && KETEN_STATIONS[id];
        function toon() {
            const q = norm(zoek.value.trim());
            const deel = SYSTEMEN.filter(s => (!cat || s.categorie === cat) && (!q || norm([s.naam, s.leverancier, s.wat, (s.punten || []).join(' '), s.koppeling, s.noot].join(' ')).includes(q)));
            $('nl-systemen').innerHTML = SYSTEEM_CATEGORIEEN.map(c => {
                const g = deel.filter(s => s.categorie === c);
                if (!g.length) return '';
                return `<h3 class="zs-sectiekop">${esc(c)}</h3><div class="zs-kaarten">${g.map(s => `
                    <section class="zs-kaart nl-systeem" id="sys-${esc(s.id)}">
                        <div class="nl-kop"><h3>${esc(s.naam)}</h3><span class="zs-label ${esc(s.status)}">${esc(s.label)}</span></div>
                        ${s.leverancier ? `<div class="klein">${esc(s.leverancier)}</div>` : ''}
                        <p>${esc(s.wat)}</p>
                        ${s.punten && s.punten.length ? `<ul>${s.punten.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
                        ${s.koppeling ? `<p class="klein"><strong>Koppeling:</strong> ${esc(s.koppeling)}</p>` : ''}
                        ${s.noot ? `<p class="nl-noot">${esc(s.noot)}</p>` : ''}
                        ${opSpoor(s.id) ? `<a class="nl-spoorlink" href="${pre}keten.html?station=${esc(s.id)}">Bekijk op de ketenkaart</a>` : ''}
                    </section>`).join('')}</div>`;
            }).join('') || '<p class="klein">Geen systeem gevonden.</p>';
        }
        zoek.addEventListener('input', toon);
        toon();
        if (location.hash) { const e = document.getElementById(location.hash.slice(1)); if (e) { e.classList.add('nl-licht'); setTimeout(() => e.scrollIntoView({ block: 'center' }), 50); } }
    }

    // ---------- Ketenafstemming: live zaaktypen uit dezelfde bron ----------
    function ketenafstemming() {
        const h = $('nl-live');
        if (!h) return;
        const live = ZAAKTYPEN.filter(z => z.status === 'live');
        h.innerHTML = `<div class="zs-kaarten">${ZAAKTYPE_DOMEINEN.map(d => {
            const g = live.filter(z => z.domein === d);
            return g.length ? `<div class="zs-kaart"><h3>${esc(d)}</h3><ul>${g.map(z => `<li>${esc(z.naam)}</li>`).join('')}</ul></div>` : '';
        }).join('')}</div>
        <p style="margin-top:.8rem"><a class="zs-knop licht" href="../naslag/zaaktypen.html">Alle zaaktypen, ook gepland</a> <a class="zs-knop licht" href="../naslag/zaaktypen.html#pip">Wat is zichtbaar op de PIP</a></p>`;
    }

    // ---------- Team Registratie: welke route volgt een stuk? ----------
    function registratie() {
        const zoek = $('tr-zoek'), uit = $('tr-uitkomst');
        // postroute: alleen tonen als die vaststaat. Balieprocessen blijven in Centric BZ; route van nagezonden post nog niet bevestigd.
        const route = z => z.status === 'live'
            ? '<span class="zs-label live">Aangesloten</span><span class="tr-pijl">Dyanix → werkvoorraad Rx.Enterprise</span>'
            : '<span class="zs-label niet">Niet aangesloten</span>' + (z.zoekwoorden && /balie/.test(z.zoekwoorden) ? '' : '<span class="tr-pijl">Kofax → werkvoorraad Corsa</span>');
        function toon() {
            const q = norm(zoek.value.trim());
            if (q.length < 2) { uit.innerHTML = ''; return; }
            const termen = q.split(/\s+/);
            const deel = ZAAKTYPEN.filter(z => termen.every(t => norm(z.naam + ' ' + z.domein + ' ' + (z.zoekwoorden || '')).includes(t)));
            uit.innerHTML = deel.length
                ? deel.map(z => `<div class="tr-treffer"><strong>${esc(z.naam)}</strong><div class="tr-regel">${route(z)}</div>${z.status !== 'live' && z.toelichting ? `<span class="klein">${esc(z.toelichting)}</span>` : ''}</div>`).join('')
                : '<div class="tr-treffer"><strong>Niet gevonden in de lijst</strong><div class="tr-regel"><span class="zs-label niet">Niet aangesloten</span><span class="tr-pijl">Kofax → werkvoorraad Corsa</span></div><span class="klein">Staat een zaaktype niet in de lijst, dan is het niet aangesloten.</span></div>';
        }
        zoek.addEventListener('input', toon);
    }

    const doe = { zaaktypen, begrippen, systemen, ketenafstemming, registratie }[pagina];
    if (doe) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', doe); else doe(); }
})();
