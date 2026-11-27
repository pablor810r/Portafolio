// PABLOR Portfolio App - Gestión de galería, carrito y pagos

const APP = {
    data: null,
    currentFilter: 'all',

    async init() {
        try {
            const response = await fetch('data.json');
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            this.data = await response.json();
            if (!Array.isArray(this.data.works)) throw new Error('El archivo de datos no contiene una lista de obras.');

            this.trackVisit();
            this.renderGallery();
            this.updateStats();
            this.setupEventListeners();
        } catch (e) {
            console.error('Error loading data:', e);
        }
    },
    
    // Track visits
    trackVisit() {
        try {
            const storedVisits = Number.parseInt(localStorage.getItem('pablor_visits') || '0', 10);
            const visits = Number.isFinite(storedVisits) ? storedVisits : 0;
            localStorage.setItem('pablor_visits', String(visits + 1));
            localStorage.setItem('pablor_last_visit', new Date().toISOString());
        } catch (error) {
            console.warn('No se pudo guardar la visita en este navegador.', error);
        }
    },
    
    // Renderizar galería
    renderGallery() {
        const container = document.getElementById('gallery-container');
        if (!container) return;
        
        // Limpiar excepto el cartel "Próximamente"
        const works = this.filterWorks();
        let html = '';
        
        works.forEach(work => {
            html += this.createWorkCard(work);
        });
        
        // Agregar cartel próximamente
        html += `
            <div class="art-card opacity-40 border-2 border-dashed border-white/20 flex flex-col items-center justify-center hover:transform-none">
                <svg class="w-12 h-12 text-white/30 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                </svg>
                <span class="text-xs tracking-[0.3em] uppercase text-white/50">Próximamente</span>
                <p class="text-xs text-white/30 mt-2 text-center px-4">Nuevas obras en proceso</p>
            </div>
        `;
        
        container.innerHTML = html;
    },
    
    // Crear tarjeta de obra
    createWorkCard(work) {
        const category = work.status === 'proceso' ? 'proceso' : work.category;
        const hasBadgeColor = category === 'urbano' ? 'BLOR' : category.toUpperCase();
        const badgeClass = work.category === 'urbano' ? 'bg-[#ff6b35] text-white' : 
                          work.category === 'digital' ? 'bg-[var(--neon-blue)] text-[var(--deep-navy)]' :
                          'bg-[var(--electric-purple)] text-white';
        const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[character]);
        
        return `
            <div class="art-card ${escapeHTML(category)}" data-image="${escapeHTML(work.image)}" data-title="${escapeHTML(work.title)}" data-description="${escapeHTML(work.description)}" role="button" tabindex="0">
                <div class="art-card-badge ${badgeClass}">${escapeHTML(hasBadgeColor)}</div>
                <img src="${escapeHTML(work.imageWebp || work.image)}" alt="${escapeHTML(work.title)}" loading="lazy" width="400" height="400" class="w-full h-full object-cover">
                <div class="p-4">
                    <h3 class="font-bold text-white mb-1">${escapeHTML(work.title)}</h3>
                    <p class="text-xs text-gray-400">${escapeHTML(work.location)}, ${escapeHTML(work.date)}</p>
                    ${work.price > 0 ? `<p class="text-[#ff6b35] font-bold mt-2">$${Number(work.price).toLocaleString('es-CO')}</p>` : ''}
                </div>
            </div>
        `;
    },
    
    // Filtrar obras
    filterWorks() {
        return this.data.works
            .filter((work) => this.currentFilter === 'all' ||
                (this.currentFilter === 'proceso' ? work.status === 'proceso' : work.category === this.currentFilter))
            .sort((a, b) => a.order - b.order);
    },
    
    // Lightbox
    openLightbox(image, title, description) {
        const lightbox = document.getElementById('lightbox');
        document.getElementById('lightbox-image').src = image;
        document.getElementById('lightbox-title').textContent = title;
        document.getElementById('lightbox-description').textContent = description;
        lightbox.classList.remove('hidden');
        lightbox.classList.add('flex');
        document.body.style.overflow = 'hidden';
    },
    
    // Filtro de galería
    filterGallery(category) {
        this.currentFilter = category;
        document.querySelectorAll('#portfolio [onclick*="filterGallery"]').forEach((button) => {
            const active = button.getAttribute('onclick').includes(`'${category}'`);
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });
        if (!Array.isArray(this.data?.works)) return;
        this.renderGallery();
    },
    
    // Estadísticas
    updateStats() {
        const statsEl = document.getElementById('stats-visits');
        if (!statsEl) return;
        try {
            statsEl.textContent = localStorage.getItem('pablor_visits') || '0';
        } catch (error) {
            statsEl.textContent = '0';
        }
    },
    
    // Event listeners
    setupEventListeners() {
        // Cerrar lightbox
        const lightbox = document.getElementById('lightbox');
        if (lightbox) {
            lightbox.addEventListener('click', (e) => {
                if (e.target === lightbox) {
                    lightbox.classList.add('hidden');
                    lightbox.classList.remove('flex');
                    document.body.style.overflow = 'auto';
                }
            });
        }

        const gallery = document.getElementById('gallery-container');
        gallery?.addEventListener('click', (event) => {
            const card = event.target.closest('.art-card[data-image]');
            if (card) this.openLightbox(card.dataset.image, card.dataset.title, card.dataset.description);
        });
        gallery?.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                const card = event.target.closest('.art-card[data-image]');
                if (card) {
                    event.preventDefault();
                    this.openLightbox(card.dataset.image, card.dataset.title, card.dataset.description);
                }
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') closeLightbox();
        });
        
        // Compartir en redes
        window.shareOnSocial = function(platform) {
            const url = window.location.href;
            const title = 'Descubre el arte de PABLOR/BLOR - Muralismo & Arte Digital';
            const links = {
                facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
                twitter: `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
                whatsapp: `https://wa.me/?text=${title} ${url}`,
                linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
            };
            window.open(links[platform], '_blank', 'width=600,height=400');
        };
    }
};

function initializeNavigation() {
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');

    document.querySelectorAll('a[href="#proyecto-ia"]').forEach((link) => {
        link.addEventListener('click', () => {
            const details = document.querySelector('#proyecto-ia details');
            if (details) details.open = true;
        });
    });

    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });

        mobileMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
            });
        });
    }
}

function openLightbox(image, title, description) {
    APP.openLightbox(image, title, description);
}

function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;
    lightbox.classList.add('hidden');
    lightbox.classList.remove('flex');
    document.body.style.overflow = 'auto';
}

function filterGallery(category) {
    APP.filterGallery(category);
}

document.addEventListener('DOMContentLoaded', () => {
    initializeNavigation();
    APP.init();
});
