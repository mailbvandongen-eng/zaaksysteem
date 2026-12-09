// Zaaksysteem Flow Visualisatie - Interactiviteit
document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    initPerspectiveSwitcher();
    initVinkjes();
    initToggles();
});

// Navigation active state
function initNavigation() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('nav a');

    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPage || (currentPage === '' && href === 'index.html')) {
            link.classList.add('active');
        }
    });
}

// Flow diagram interactivity
function initPerspectiveSwitcher() {
    const cards = document.querySelectorAll('.perspective-card');
    const flowLayers = document.querySelectorAll('.flow-layer');

    cards.forEach(card => {
        card.addEventListener('click', function() {
            const perspective = this.dataset.perspective;

            // Update active state
            cards.forEach(c => c.classList.remove('active'));
            this.classList.add('active');

            // Show relevant flow elements
            highlightPerspective(perspective);
        });
    });
}

function highlightPerspective(perspective) {
    const allNodes = document.querySelectorAll('.flow-diagram .node');

    const perspectiveNodes = {
        'aanvrager': ['gemeentewestland', 'formulier', 'digid', 'pip', 'notificatie'],
        'behandelaar': ['rx-enterprise', 'afhandelsysteem', 'werkvoorraad', 'dossier'],
        'kcc': ['rx-front', 'rx-enterprise', 'klantbeeld'],
        'registratie': ['scanner', 'rx-enterprise', 'werkvoorraad', 'dossier'],
        'fb': ['rx-enterprise', 'afhandelsysteem', 'enable-u', 'zaaktype'],
        'ib': ['i-navigator', 'zaaktype', 'proces']
    };

    const relevantNodes = perspectiveNodes[perspective] || [];

    allNodes.forEach(node => {
        const nodeId = node.dataset.system;
        if (relevantNodes.includes(nodeId) || relevantNodes.length === 0) {
            node.style.opacity = '1';
        } else {
            node.style.opacity = '0.3';
        }
    });
}

// 7 Vinkjes animation
function initVinkjes() {
    const vinkjes = document.querySelectorAll('.vinkje');
    let currentIndex = 0;

    const playBtn = document.getElementById('play-vinkjes');
    if (!playBtn) return;

    playBtn.addEventListener('click', function() {
        // Reset
        vinkjes.forEach(v => {
            v.classList.remove('active', 'completed');
        });
        currentIndex = 0;

        // Animate through vinkjes
        animateVinkje();
    });

    function animateVinkje() {
        if (currentIndex >= vinkjes.length) return;

        // Mark previous as completed
        if (currentIndex > 0) {
            vinkjes[currentIndex - 1].classList.remove('active');
            vinkjes[currentIndex - 1].classList.add('completed');
        }

        // Mark current as active
        vinkjes[currentIndex].classList.add('active');
        vinkjes[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });

        currentIndex++;

        if (currentIndex < vinkjes.length) {
            setTimeout(animateVinkje, 1500);
        } else {
            setTimeout(() => {
                vinkjes[vinkjes.length - 1].classList.remove('active');
                vinkjes[vinkjes.length - 1].classList.add('completed');
            }, 1500);
        }
    }
}

// Toggle switches
function initToggles() {
    const toggles = document.querySelectorAll('.toggle');

    toggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            this.classList.toggle('active');

            const target = this.dataset.target;
            if (target === 'tech-layer') {
                // Toggle both tech layer elements (SVG groups)
                const layer1 = document.getElementById('tech-layer');
                const layer2 = document.getElementById('tech-layer-2');
                const isVisible = this.classList.contains('active');

                if (layer1) layer1.style.display = isVisible ? 'block' : 'none';
                if (layer2) layer2.style.display = isVisible ? 'block' : 'none';
            }
        });
    });

    // Hide tech layers by default
    const layer1 = document.getElementById('tech-layer');
    const layer2 = document.getElementById('tech-layer-2');
    if (layer1) layer1.style.display = 'none';
    if (layer2) layer2.style.display = 'none';
}

// "Volg de zaak" animation
function startZaakAnimation(flowType = 'simform') {
    const svg = document.querySelector('.flow-diagram svg');
    if (!svg) return;

    // Define paths for different flow types
    const paths = {
        'simform': [
            { x: 100, y: 100 },  // Start: gemeentewestland.nl
            { x: 250, y: 100 },  // SIMform
            { x: 400, y: 100 },  // DigiD
            { x: 550, y: 100 },  // Rx.Enterprise
            { x: 550, y: 200 },  // ZS-DMS
            { x: 700, y: 200 },  // Afhandelsysteem
            { x: 700, y: 300 },  // Enable-U
            { x: 550, y: 300 },  // PIP
            { x: 400, y: 300 }   // Notificatie
        ],
        'burgerzaken': [
            { x: 100, y: 100 },  // gemeentewestland.nl
            { x: 250, y: 100 },  // eDiensten
            { x: 400, y: 100 },  // Cloud Adapter
            { x: 550, y: 100 },  // Centric BZ
            { x: 550, y: 200 },  // ZS-DMS
            { x: 700, y: 200 },  // Rx.Enterprise
            { x: 700, y: 300 },  // PIP
        ]
    };

    const pathPoints = paths[flowType] || paths['simform'];

    // Create or get the moving dot
    let dot = svg.querySelector('.zaak-dot');
    if (!dot) {
        dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.classList.add('zaak-dot');
        svg.appendChild(dot);
    }

    // Animate along path
    let currentPoint = 0;
    dot.classList.add('moving');

    function moveToNext() {
        if (currentPoint >= pathPoints.length) {
            dot.classList.remove('moving');
            return;
        }

        const point = pathPoints[currentPoint];
        dot.setAttribute('cx', point.x);
        dot.setAttribute('cy', point.y);

        currentPoint++;
        setTimeout(moveToNext, 800);
    }

    moveToNext();
}

// Export for use in HTML
window.highlightPerspective = highlightPerspective;
window.startZaakAnimation = startZaakAnimation;
