// Testrit: de trein is je testzaak. Per station een opdracht en een vraag.
// Ja → station groen, trein rijdt door. Nee → trein stopt, station rood, oorzaken.
// Voortgang per rit op dit toestel; elke Ja/Nee telt ook als check voor het station (ketentest en dashboard).
(function () {
    'use strict';
    const h = document.getElementById('rit');
    if (!h || typeof TESTRITTEN === 'undefined') return;
    const S = KETEN_STATIONS;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const sleutel = id => 'kt-testrit-' + id;
    const TREIN = '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>';
    const tijd = d => new Date(d).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

    let ritId = TESTRITTEN[0].id;
    const lees = id => { try { return JSON.parse(localStorage.getItem(sleutel(id)) || 'null') || nieuw(); } catch (e) { return nieuw(); } };
    const nieuw = () => ({ stap: 0, uitkomst: {}, gestart: null });
    const bewaar = (id, st) => { try { localStorage.setItem(sleutel(id), JSON.stringify(st)); } catch (e) { /* */ } };

    function teken(scroll) {
        const rit = TESTRITTEN.find(r => r.id === ritId);
        const st = lees(rit.id);
        const lijn = KETEN_LIJNEN.find(l => l.id === rit.lijn);
        const kleur = lijn ? lijn.kleur : 'var(--primary)';
        const n = rit.stappen.length;
        const gestopt = Object.values(st.uitkomst).includes('nee');
        const klaar = !gestopt && st.stap >= n;

        h.style.setProperty('--lijn', kleur);
        h.innerHTML = `
            <div class="rit-kop">
                <div><span class="rit-label">Testrit</span><h3>${esc(rit.naam)}</h3><p class="klein">${esc(rit.doel)}</p></div>
                ${TESTRITTEN.length > 1 ? `<div class="zs-filters">${TESTRITTEN.map(r => `<button class="zs-chip" aria-pressed="${r.id === rit.id}" data-rit="${r.id}">${esc(r.naam)}</button>`).join('')}</div>` : ''}
            </div>
            ${klaar ? `<p class="rit-uitslag ok">De trein is aangekomen: alle ${n} stations werken.${st.klaar ? ' <span class="klein">' + tijd(st.klaar) + '</span>' : ''}</p>` : ''}
            ${gestopt ? `<p class="rit-uitslag storing">De trein is gestopt bij station ${st.stap + 1}: ${esc(rit.stappen[st.stap].titel)}.</p>` : ''}
            <ol class="rit-baan">
                ${rit.stappen.map((s, i) => {
                    const u = st.uitkomst[i];
                    const status = u === 'ja' ? 'ok' : u === 'nee' ? 'storing' : (i === st.stap && !klaar ? 'nu' : 'wacht');
                    const open = i === st.stap && !klaar;
                    const oorzaken = s.oorzaken || (S[s.station].check && S[s.station].check.oorzaken) || [];
                    return `<li class="rit-stap ${status}" data-i="${i}">
                        <span class="rit-stip" aria-hidden="true"></span>
                        <div class="rit-tekst">
                            <strong>${esc(s.titel)}</strong><span class="klein">${esc(S[s.station].naam)}</span>
                            ${open ? `
                                <p class="rit-opdracht">${esc(s.opdracht)}</p>
                                ${s.link ? `<a class="rit-link" href="${esc(s.link[1])}" target="_blank" rel="noopener">${esc(s.link[0])}</a>` : ''}
                                <p class="rit-vraag">${esc(s.vraag)}</p>
                                ${u === 'nee' ? `
                                    <p class="kt-oorzaak-kop">Waarschijnlijk A of B:</p>
                                    <ol class="kt-oorzaken">${oorzaken.map((o, j) => `<li><b>${'ABCDE'[j]}</b>${esc(o)}</li>`).join('')}</ol>
                                    <div class="rit-knoppen"><button class="rit-opnieuw">Opnieuw proberen</button></div>`
                                : `<div class="rit-knoppen">
                                    <button class="kt-nee rit-nee"><svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>Nee</button>
                                    <button class="kt-ja rit-ja"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>Ja, werkt</button></div>`}` : ''}
                        </div>
                    </li>`; }).join('')}
            </ol>
            <div class="rit-trein" aria-hidden="true"><svg viewBox="0 0 24 24">${TREIN}</svg></div>
            <div class="rit-onder">
                ${st.gestart ? `<span class="klein">Gestart ${tijd(st.gestart)}</span>` : '<span class="klein">De trein staat klaar bij het eerste station.</span>'}
                ${st.gestart ? '<button class="rit-nieuw">Nieuwe rit</button>' : ''}
            </div>`;

        // Trein bij het huidige (of laatste) station zetten — na de opbouw, en opnieuw als de maat verandert
        const trein = h.querySelector('.rit-trein');
        trein.classList.toggle('gestopt', gestopt);
        trein.classList.toggle('aangekomen', klaar);
        h.dataset.treinBij = String(Math.min(st.stap, n - 1));
        plaatsTrein();
        requestAnimationFrame(plaatsTrein);

        h.querySelectorAll('[data-rit]').forEach(b => b.addEventListener('click', () => { ritId = b.dataset.rit; teken(); }));
        const zet = antwoord => {
            const s = rit.stappen[st.stap];
            if (!st.gestart) st.gestart = new Date().toISOString();
            st.uitkomst[st.stap] = antwoord;
            if (antwoord === 'ja') { st.stap++; if (st.stap >= n) st.klaar = new Date().toISOString(); }
            bewaar(rit.id, st);
            if (window.KT) window.KT.zetCheck(s.station, antwoord);
            teken(true);
        };
        const ja = h.querySelector('.rit-ja'), nee = h.querySelector('.rit-nee');
        if (ja) ja.addEventListener('click', () => zet('ja'));
        if (nee) nee.addEventListener('click', () => zet('nee'));
        const opn = h.querySelector('.rit-opnieuw');
        if (opn) opn.addEventListener('click', () => { delete st.uitkomst[st.stap]; bewaar(rit.id, st); teken(true); });
        const nw = h.querySelector('.rit-nieuw');
        if (nw) nw.addEventListener('click', () => { bewaar(rit.id, nieuw()); teken(true); });

        if (scroll) {
            const nu = h.querySelector('.rit-stap.nu, .rit-stap.storing') || h.querySelector('.rit-uitslag');
            if (nu) {
                const r = nu.getBoundingClientRect();
                if (r.top < 120 || r.bottom > innerHeight - 100) nu.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            }
        }
    }

    function plaatsTrein() {
        const trein = h.querySelector('.rit-trein');
        const doel = h.querySelector(`.rit-stap[data-i="${h.dataset.treinBij}"] .rit-stip`);
        if (!trein || !doel) return;
        let x = doel.offsetWidth / 2, y = doel.offsetHeight / 2, e = doel;
        while (e && e !== h) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
        const plek = `translate(${x}px, ${y}px)`;
        if (h.dataset.treinPlek === undefined) {
            // eerste keer: direct op zijn plek, niet vanuit de hoek komen aanrijden
            trein.style.transition = 'none';
            trein.style.transform = plek;
            trein.getBoundingClientRect();
            trein.style.transition = '';
        } else if (h.dataset.treinPlek !== plek) {
            // na opnieuw tekenen: vanaf de vorige plek naar de nieuwe rijden
            trein.style.transition = 'none';
            trein.style.transform = h.dataset.treinPlek;
            trein.getBoundingClientRect();
            trein.style.transition = '';
            trein.style.transform = plek;
        } else trein.style.transform = plek;
        h.dataset.treinPlek = plek;
    }

    teken();
    addEventListener('load', plaatsTrein);
    if ('ResizeObserver' in window) new ResizeObserver(plaatsTrein).observe(h);
    else addEventListener('resize', plaatsTrein);
})();
