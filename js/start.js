// Startpagina: stand van zaken en de lijnen in het kort, uit dezelfde gegevens als de ketenkaart en de naslag.
(function () {
    'use strict';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const live = ZAAKTYPEN.filter(z => z.status === 'live');
    const gepland = ZAAKTYPEN.filter(z => z.status === 'gepland');
    const pip = SYSTEMEN.find(s => s.id === 'pip');
    document.getElementById('st-stand').innerHTML = [
        [live.length, 'zaaktypen aangesloten', 'naslag/zaaktypen.html'],
        [live.filter(z => z.domein === 'Burgerzaken').length, 'daarvan Burgerzaken', 'naslag/zaaktypen.html'],
        [gepland.length, 'zaaktypen gepland', 'naslag/zaaktypen.html'],
        [pip ? pip.label : '', 'PIP', 'componenten/pip.html']
    ].map(([n, t, h]) => `<a class="st-tegel${typeof n === 'number' ? '' : ' tekst'}" href="${h}"><strong>${esc(n)}</strong><span>${esc(t)}</span></a>`).join('');

    // Per lijn de stations van de eerste rit, als korte spoorstrook
    document.getElementById('st-lijnen').innerHTML = KETEN_LIJNEN.map(l => {
        const stops = (l.ritten[0] ? l.ritten[0].stops.map(s => s[0]) : l.knopen.map(k => k.s));
        return `<a class="st-lijn" href="keten.html#${l.id}" style="--lijn:${l.kleur}">
            <span class="st-naam">${esc(l.naam)}</span>
            <strong class="st-vraag">${esc(l.vraag)}</strong>
            <ol class="st-strook">${stops.map(id => `<li class="${KETEN_STATIONS[id].type === 'wissel' ? 'wissel' : ''}">${esc(KETEN_STATIONS[id].naam)}</li>`).join('')}</ol>
            <span class="st-test">Bekijk op de kaart</span>
        </a>`;
    }).join('');
})();
