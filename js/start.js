// Startpagina: de vier vragen van de inwoner als korte schema's (uit js/keten-data.js).
(function () {
    'use strict';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Per lijn de stations van de eerste rit, als korte spoorstrook
    document.getElementById('st-lijnen').innerHTML = KETEN_LIJNEN.slice(0, 4).map(l => {
        const stops = (l.ritten[0] ? l.ritten[0].stops.map(s => s[0]) : l.knopen.map(k => k.s));
        return `<a class="st-lijn" href="keten.html#${l.id}" style="--lijn:${l.kleur}">
            <strong class="st-vraag">${esc(l.vraag)}</strong>
            <ol class="st-strook">${stops.map(id => `<li class="${KETEN_STATIONS[id].type === 'wissel' ? 'wissel' : ''}">${esc(KETEN_STATIONS[id].naam)}</li>`).join('')}</ol>
        </a>`;
    }).join('');
})();
