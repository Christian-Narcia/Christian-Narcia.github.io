/* ==========================================================================
   Tabs (one section visible at a time, driven by the URL hash)
   ========================================================================== */
const DEFAULT_TAB = 'about';
const panels = document.querySelectorAll('.panel');
const navLinks = document.querySelectorAll('.site-nav a[data-tab]');
const nav = document.getElementById('site-nav');
const navToggle = document.querySelector('.nav-toggle');

// Panels are keyed by data-panel (not id) so the browser never jumps to them on load.
const getPanel = id => document.querySelector(`.panel[data-panel="${CSS.escape(id)}"]`);

const PANEL_OUT_MS = 120; // keep in sync with .panel.is-leaving in styles.css
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let switchTimer = null;

function showSection(id) {
    const target = getPanel(id);
    if (!target) return;

    const current = document.querySelector('.panel.is-active');
    const leaving = document.querySelector('.panel.is-leaving');

    if (current !== target) {
        clearTimeout(switchTimer);

        // Swap panels once the old one has faded out (page is reset to the top while nothing is visible)
        const reveal = () => {
            panels.forEach(p => p.classList.remove('is-active', 'is-leaving'));
            target.classList.add('is-active');
            window.scrollTo({ top: 0, behavior: 'instant' });
        };

        if (prefersReducedMotion.matches || (!current && !leaving)) {
            reveal();
        } else {
            if (current) current.classList.replace('is-active', 'is-leaving');
            switchTimer = setTimeout(reveal, PANEL_OUT_MS);
        }
    }

    navLinks.forEach(link => {
        if (link.dataset.tab === id) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    });

    if (id === 'research') loadProjects();
    closeNav();
}

function routeFromHash() {
    const id = location.hash.slice(1);
    showSection(id && getPanel(id) ? id : DEFAULT_TAB);
}

document.querySelectorAll('a[data-tab]').forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        const id = link.dataset.tab;
        if (location.hash.slice(1) !== id) history.pushState(null, '', '#' + id);
        showSection(id);
    });
});

window.addEventListener('popstate', routeFromHash);
window.addEventListener('hashchange', routeFromHash);
// Initial route runs at the bottom of this file, once everything it uses is defined.

/* ==========================================================================
   Mobile navigation
   ========================================================================== */
function closeNav() {
    nav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
}

navToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeNav();
});

document.addEventListener('click', e => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !navToggle.contains(e.target)) {
        closeNav();
    }
});

/* ==========================================================================
   Theme toggle (light by default; choice saved in localStorage)
   ========================================================================== */
const themeToggle = document.querySelector('.theme-toggle');

function currentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncThemeToggle() {
    const label = currentTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
}

themeToggle.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    if (next === 'dark') document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
    syncThemeToggle();
    window.dispatchEvent(new Event('themechange'));
});

syncThemeToggle();

/* ==========================================================================
   Research projects (loaded once from projects.json)
   ========================================================================== */
let projectsLoaded = false;

async function loadProjects() {
    if (projectsLoaded) return;
    projectsLoaded = true;

    const container = document.getElementById('grid-container');
    try {
        const response = await fetch('projects.json');
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const projects = await response.json();

        container.replaceChildren();
        projects.forEach(project => container.appendChild(buildProjectCard(project)));
    } catch (error) {
        projectsLoaded = false; // allow a retry next time the tab is opened
        console.error('Error loading projects:', error);
        const msg = document.createElement('p');
        msg.className = 'project-status';
        msg.textContent = 'Projects could not be loaded right now.';
        container.replaceChildren(msg);
    }
}

function buildProjectCard(project) {
    const hasSite = Boolean(project.site);
    const card = document.createElement(hasSite ? 'a' : 'article');
    card.className = 'project';
    if (hasSite) {
        card.href = project.site;
        card.target = '_blank';
        card.rel = 'noopener';
    }

    const media = document.createElement('div');
    media.className = 'project-media';
    const img = document.createElement('img');
    img.src = project.img;
    img.alt = project.name;
    img.loading = 'lazy';
    media.appendChild(img);

    const body = document.createElement('div');
    body.className = 'project-body';
    const title = document.createElement('h3');
    title.textContent = project.name;
    const desc = document.createElement('p');
    desc.textContent = project.description;
    body.append(title, desc);

    if (hasSite) {
        const link = document.createElement('span');
        link.className = 'project-link';
        link.textContent = 'Visit site';
        body.appendChild(link);
    } else {
        const tag = document.createElement('span');
        tag.className = 'project-tag';
        tag.textContent = 'Page coming soon';
        body.appendChild(tag);
    }

    card.append(media, body);
    return card;
}

/* ==========================================================================
   Email obfuscation (prevents simple scraping)
   ========================================================================== */
function revealEmail(event, location) {
    event.preventDefault();

    const user = 'christian.narcia01';
    const domain = 'utrgv';
    const tld = 'edu';
    const email = user + '@' + domain + '.' + tld;

    if (location === 'header') {
        const link = document.getElementById('email-link-header');
        link.href = 'mailto:' + email;
        link.querySelector('span').textContent = email;
        link.onclick = null;
    } else if (location === 'contact') {
        const display = document.getElementById('email-display');
        display.textContent = email;
        display.onclick = null;
        display.classList.remove('email-protected');
        display.classList.add('email-revealed');
    }
}

/* ==========================================================================
   Background: faint drifting node network
   ========================================================================== */
(function networkBackground() {
    const canvas = document.getElementById('bg-network');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const LINK_DIST = 140;
    const POINTER_DIST = 170;
    const SPEED = 9; // px per second

    let width = 0, height = 0, dpr = 1;
    let nodes = [];
    let rafId = null;
    let lastTime = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    // Colors per theme: grey links/nodes plus crimson accent nodes
    const PALETTES = {
        light: { line: '40, 40, 50', lineAlpha: 0.22, node: 'rgba(40, 40, 50, 0.45)', red: '168, 25, 30', redAlpha: 0.75 },
        dark:  { line: '220, 220, 230', lineAlpha: 0.14, node: 'rgba(220, 220, 230, 0.32)', red: '229, 72, 77', redAlpha: 0.7 }
    };
    let palette = PALETTES[currentTheme()];

    window.addEventListener('themechange', () => {
        palette = PALETTES[currentTheme()];
        if (rafId === null) draw(); // redraw a static (reduced-motion) frame
    });

    function makeNodes() {
        // Only the side margins are visible (the content column is masked out in CSS),
        // so use a denser field to keep those margins populated.
        const count = Math.min(220, Math.round((width * height) / 9000));
        nodes = Array.from({ length: count }, () => {
            const angle = Math.random() * Math.PI * 2;
            const speed = SPEED * (0.4 + Math.random() * 0.8);
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                r: 1.4 + Math.random() * 1.3,
                red: Math.random() < 0.22
            };
        });
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        makeNodes();
        draw();
    }

    function step(dt) {
        for (const n of nodes) {
            n.x += n.vx * dt;
            n.y += n.vy * dt;
            if (n.x < -20) n.x = width + 20;
            else if (n.x > width + 20) n.x = -20;
            if (n.y < -20) n.y = height + 20;
            else if (n.y > height + 20) n.y = -20;
        }
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        // links between nearby nodes
        ctx.lineWidth = 0.8;
        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j];
                const dx = a.x - b.x, dy = a.y - b.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < LINK_DIST * LINK_DIST) {
                    const alpha = palette.lineAlpha * (1 - Math.sqrt(d2) / LINK_DIST);
                    ctx.strokeStyle = `rgba(${palette.line}, ${alpha})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }

            // faint links to the pointer
            if (pointer.active) {
                const dx = a.x - pointer.x, dy = a.y - pointer.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < POINTER_DIST * POINTER_DIST) {
                    const alpha = 0.28 * (1 - Math.sqrt(d2) / POINTER_DIST);
                    ctx.strokeStyle = `rgba(${palette.red}, ${alpha})`;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(pointer.x, pointer.y);
                    ctx.stroke();
                }
            }
        }

        // nodes
        for (const n of nodes) {
            ctx.fillStyle = n.red ? `rgba(${palette.red}, ${palette.redAlpha})` : palette.node;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function frame(time) {
        const dt = Math.min((time - lastTime) / 1000, 0.05);
        lastTime = time;
        step(dt);
        draw();
        rafId = requestAnimationFrame(frame);
    }

    function start() {
        if (rafId !== null || reduceMotion.matches || document.hidden) return;
        lastTime = performance.now();
        rafId = requestAnimationFrame(frame);
    }

    function stop() {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 150);
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else start();
    });

    reduceMotion.addEventListener?.('change', () => {
        if (reduceMotion.matches) { stop(); draw(); }
        else start();
    });

    if (window.matchMedia('(pointer: fine)').matches) {
        window.addEventListener('pointermove', e => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.active = true;
        }, { passive: true });
        document.addEventListener('mouseout', e => {
            if (!e.relatedTarget) pointer.active = false; // pointer left the window
        });
        window.addEventListener('blur', () => { pointer.active = false; });
    }

    resize();
    start();
})();

/* ==========================================================================
   Init
   ========================================================================== */
routeFromHash();
