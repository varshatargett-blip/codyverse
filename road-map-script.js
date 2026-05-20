/**
 * devpath.io — Frontend Roadmap Script
 * Handles: connections, tooltips, zoom, progress, animations
 */

/* ============================================================
   1. CONFIGURATION — Edit roadmap connections here
   ============================================================ */

/**
 * Define which nodes connect to which.
 * Format: [fromId, toId]
 * You can add or remove connections to extend the roadmap.
 */
const CONNECTIONS = [
  // Internet section flow
  ['node-start', 'node-internet'],
  ['node-internet', 'node-http'],
  ['node-internet', 'node-dns'],
  ['node-internet', 'node-browser'],

  // Internet → HTML
  ['node-browser', 'node-html-basics'],
  ['node-http', 'node-html-basics'],

  // HTML
  ['node-html-basics', 'node-accessibility'],
  ['node-html-basics', 'node-seo'],

  // HTML → CSS
  ['node-html-basics', 'node-css-basics'],

  // CSS
  ['node-css-basics', 'node-layout'],
  ['node-layout', 'node-responsive'],
  ['node-layout', 'node-animations'],
  ['node-layout', 'node-tailwind'],
  ['node-tailwind', 'node-sass'],
  ['node-tailwind', 'node-css-modules'],

  // CSS → JS
  ['node-css-basics', 'node-js-basics'],

  // JavaScript
  ['node-js-basics', 'node-dom'],
  ['node-js-basics', 'node-async'],
  ['node-async', 'node-fetch'],
  ['node-js-basics', 'node-typescript'],
  ['node-js-basics', 'node-es-modules'],

  // JS → VCS
  ['node-js-basics', 'node-git'],
  ['node-git', 'node-github'],

  // VCS → Package Managers
  ['node-github', 'node-npm'],
  ['node-npm', 'node-vite'],
  ['node-npm', 'node-webpack'],

  // Tools → Frameworks
  ['node-vite', 'node-react'],
  ['node-vite', 'node-vue'],
  ['node-vite', 'node-angular'],
  ['node-react', 'node-nextjs'],
  ['node-react', 'node-svelte'],
  ['node-react', 'node-state'],

  // Frameworks → AI Tools
  ['node-react', 'node-copilot'],
  ['node-copilot', 'node-claude-ai'],
  ['node-copilot', 'node-cursor'],

  // AI → Testing
  ['node-state', 'node-jest'],
  ['node-jest', 'node-rtl'],
  ['node-jest', 'node-cypress'],

  // Testing → Security
  ['node-jest', 'node-https'],
  ['node-https', 'node-cors'],
  ['node-https', 'node-csp'],

  // Security → Performance
  ['node-cors', 'node-web-vitals'],
  ['node-csp', 'node-optimization'],

  // Performance → Deployment
  ['node-optimization', 'node-vercel'],
  ['node-web-vitals', 'node-netlify'],
  ['node-vercel', 'node-docker'],
  ['node-docker', 'node-cicd'],
  ['node-docker', 'node-cloud'],

  // Final
  ['node-cicd', 'node-end'],
  ['node-cloud', 'node-end'],
];

/* ============================================================
   2. STATE
   ============================================================ */
const state = {
  zoom: 1,
  minZoom: 0.4,
  maxZoom: 2.0,
  zoomStep: 0.1,
  completedNodes: new Set(JSON.parse(localStorage.getItem('devpath-completed') || '[]')),
  totalNodes: 0,
  isDragging: false,
  dragStart: { x: 0, y: 0, scrollLeft: 0, scrollTop: 0 },
};

/* ============================================================
   3. DOM REFS
   ============================================================ */
const canvas      = document.getElementById('roadmapCanvas');
const svg         = document.getElementById('connectionsSvg');
const viewport    = document.getElementById('roadmapViewport');
const tooltip     = document.getElementById('tooltip');
const tooltipText = document.getElementById('tooltipContent');
const zoomInBtn   = document.getElementById('zoomIn');
const zoomOutBtn  = document.getElementById('zoomOut');
const zoomReset   = document.getElementById('zoomReset');
const zoomDisplay = document.getElementById('zoomLevel');
const header      = document.getElementById('siteHeader');
const backToTop   = document.getElementById('backToTop');
const progressFill = document.getElementById('progressFill');
const progressCount = document.getElementById('progressCount');
const progressResetBtn = document.getElementById('progressReset');

/* ============================================================
   4. INIT
   ============================================================ */
function init() {
  indexNodes();
  applyStoredCompletion();
  updateProgress();
  scheduleConnections();
  bindNodeEvents();
  bindZoomControls();
  bindScrollEvents();
  bindDrag();
}

/* ============================================================
   5. NODE INDEXING & STAGGERED ENTRANCE
   ============================================================ */
function indexNodes() {
  const nodes = document.querySelectorAll('.rm-node');
  state.totalNodes = nodes.length;

  nodes.forEach((node, i) => {
    // Stagger the entrance animation
    node.style.animationDelay = `${i * 0.04}s`;
  });
}

/* ============================================================
   6. SVG CONNECTIONS
   ============================================================ */

/**
 * Wait for layout to settle, then draw connections.
 * Uses ResizeObserver to redraw if the canvas changes size.
 */
function scheduleConnections() {
  // Initial draw — wait for fonts/layout
  requestAnimationFrame(() => {
    setTimeout(drawConnections, 200);
  });

  // Redraw on resize
  const ro = new ResizeObserver(() => drawConnections());
  ro.observe(canvas);
}

/**
 * Draw all SVG connector paths between nodes.
 */
function drawConnections() {
  // Clear existing paths
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  // Size SVG to match canvas
  svg.setAttribute('width', canvas.offsetWidth);
  svg.setAttribute('height', canvas.offsetHeight);

  CONNECTIONS.forEach(([fromId, toId], index) => {
    const fromEl = document.getElementById(fromId);
    const toEl   = document.getElementById(toId);
    if (!fromEl || !toEl) return;

    const path = buildConnectionPath(fromEl, toEl);
    if (!path) return;

    const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pathEl.setAttribute('d', path);
    pathEl.setAttribute('class', 'connection-line animated');

    // Stagger animation offset for flowing effect
    pathEl.style.animationDelay = `${index * 0.3}s`;

    svg.appendChild(pathEl);
  });
}

/**
 * Build a smooth cubic Bezier path between two elements.
 * @param {HTMLElement} fromEl
 * @param {HTMLElement} toEl
 * @returns {string|null} SVG path data
 */
function buildConnectionPath(fromEl, toEl) {
  const canvasRect = canvas.getBoundingClientRect();
  const fromRect   = fromEl.getBoundingClientRect();
  const toRect     = toEl.getBoundingClientRect();

  // Convert to canvas-local coordinates
  const x1 = fromRect.left + fromRect.width  / 2 - canvasRect.left;
  const y1 = fromRect.top  + fromRect.height     - canvasRect.top;
  const x2 = toRect.left   + toRect.width   / 2 - canvasRect.left;
  const y2 = toRect.top                          - canvasRect.top;

  if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) return null;

  // Control points for smooth S-curve
  const dy = Math.abs(y2 - y1);
  const cp1y = y1 + Math.min(dy * 0.5, 60);
  const cp2y = y2 - Math.min(dy * 0.5, 60);

  return `M ${x1} ${y1} C ${x1} ${cp1y}, ${x2} ${cp2y}, ${x2} ${y2}`;
}

/* ============================================================
   7. TOOLTIP
   ============================================================ */

let tooltipTimeout = null;

function showTooltip(node, event) {
  const text = node.dataset.tooltip;
  if (!text) return;

  tooltipText.textContent = text;
  tooltip.setAttribute('aria-hidden', 'false');
  tooltip.classList.add('visible');

  positionTooltip(event);
}

function positionTooltip(event) {
  const pad = 12;
  const tw  = tooltip.offsetWidth  || 280;
  const th  = tooltip.offsetHeight || 80;
  const vw  = window.innerWidth;
  const vh  = window.innerHeight;

  let x = event.clientX - tw / 2;
  let y = event.clientY - th - 16;

  // Keep inside viewport
  x = Math.max(pad, Math.min(x, vw - tw - pad));
  y = y < pad ? event.clientY + 16 : y;

  tooltip.style.left = `${x}px`;
  tooltip.style.top  = `${y}px`;
}

function hideTooltip() {
  tooltip.classList.remove('visible');
  tooltip.setAttribute('aria-hidden', 'true');
}

/* ============================================================
   8. NODE EVENTS (hover, click, completion)
   ============================================================ */
function bindNodeEvents() {
  const nodes = document.querySelectorAll('.rm-node');

  nodes.forEach(node => {
    // Tooltip on hover
    node.addEventListener('mouseenter', (e) => {
      clearTimeout(tooltipTimeout);
      showTooltip(node, e);
    });

    node.addEventListener('mousemove', (e) => {
      positionTooltip(e);
    });

    node.addEventListener('mouseleave', () => {
      tooltipTimeout = setTimeout(hideTooltip, 80);
    });

    // Toggle completion on click (skip start/end nodes)
    node.addEventListener('click', () => {
      if (node.id === 'node-start' || node.id === 'node-end') return;
      toggleCompletion(node);
    });
  });

  // Progress reset
  progressResetBtn.addEventListener('click', () => {
    state.completedNodes.clear();
    saveCompletion();
    document.querySelectorAll('.rm-node.completed').forEach(n => n.classList.remove('completed'));
    updateProgress();
  });
}

function toggleCompletion(node) {
  const id = node.id;
  if (!id) return;

  if (state.completedNodes.has(id)) {
    state.completedNodes.delete(id);
    node.classList.remove('completed');
  } else {
    state.completedNodes.add(id);
    node.classList.add('completed');
    playCompletionPulse(node);
  }

  saveCompletion();
  updateProgress();
}

function playCompletionPulse(node) {
  node.animate([
    { transform: 'scale(1)' },
    { transform: 'scale(1.12)' },
    { transform: 'scale(1)' },
  ], { duration: 300, easing: 'ease-in-out' });
}

function applyStoredCompletion() {
  state.completedNodes.forEach(id => {
    const node = document.getElementById(id);
    if (node) node.classList.add('completed');
  });
}

function saveCompletion() {
  localStorage.setItem('devpath-completed', JSON.stringify([...state.completedNodes]));
}

function updateProgress() {
  // Count only regular nodes (not start/end)
  const all = document.querySelectorAll('.rm-node:not(.node-start):not(.node-end)');
  const total = all.length;
  const done  = [...all].filter(n => state.completedNodes.has(n.id)).length;

  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  progressFill.style.width = `${pct}%`;
  progressCount.textContent = `${done} / ${total} completed`;
}

/* ============================================================
   9. ZOOM CONTROLS
   ============================================================ */
function setZoom(level) {
  state.zoom = Math.max(state.minZoom, Math.min(state.maxZoom, level));
  canvas.style.transform = `scale(${state.zoom})`;
  zoomDisplay.textContent = `${Math.round(state.zoom * 100)}%`;
}

function bindZoomControls() {
  zoomInBtn.addEventListener('click',  () => setZoom(state.zoom + state.zoomStep));
  zoomOutBtn.addEventListener('click', () => setZoom(state.zoom - state.zoomStep));
  zoomReset.addEventListener('click',  () => setZoom(1));

  // Mouse wheel zoom on canvas
  viewport.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -state.zoomStep : state.zoomStep;
      setZoom(state.zoom + delta);
    }
  }, { passive: false });

  // Keyboard zoom
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === '=') { e.preventDefault(); setZoom(state.zoom + state.zoomStep); }
    if ((e.ctrlKey || e.metaKey) && e.key === '-') { e.preventDefault(); setZoom(state.zoom - state.zoomStep); }
    if ((e.ctrlKey || e.metaKey) && e.key === '0') { e.preventDefault(); setZoom(1); }
  });
}

/* ============================================================
   10. DRAG TO PAN
   ============================================================ */
function bindDrag() {
  viewport.addEventListener('mousedown', (e) => {
    // Only pan on middle click or if target is the viewport/canvas (not a node)
    if (e.button === 1 || e.target === viewport || e.target === canvas || e.target === svg) {
      state.isDragging = true;
      state.dragStart = {
        x: e.clientX,
        y: e.clientY,
        scrollLeft: viewport.scrollLeft,
        scrollTop: viewport.scrollTop,
      };
      viewport.classList.add('dragging');
      e.preventDefault();
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!state.isDragging) return;
    const dx = e.clientX - state.dragStart.x;
    const dy = e.clientY - state.dragStart.y;
    viewport.scrollLeft = state.dragStart.scrollLeft - dx;
    viewport.scrollTop  = state.dragStart.scrollTop  - dy;
  });

  document.addEventListener('mouseup', () => {
    state.isDragging = false;
    viewport.classList.remove('dragging');
  });
}

/* ============================================================
   11. SCROLL EVENTS (header + back-to-top)
   ============================================================ */
function bindScrollEvents() {
  window.addEventListener('scroll', () => {
    // Sticky header shadow
    if (window.scrollY > 10) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Back-to-top visibility
    if (window.scrollY > 400) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }
  }, { passive: true });

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ============================================================
   12. INTERSECTION OBSERVER — animate sections into view
   ============================================================ */
function observeSections() {
  const sections = document.querySelectorAll('.rm-section');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);

        // Redraw connections as sections come into view
        setTimeout(drawConnections, 100);
      }
    });
  }, { threshold: 0.05 });

  sections.forEach(section => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(30px)';
    section.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(section);
  });
}

/* ============================================================
   13. WINDOW RESIZE — redraw connections
   ============================================================ */
window.addEventListener('resize', () => {
  clearTimeout(window._resizeTimer);
  window._resizeTimer = setTimeout(drawConnections, 200);
});

/* ============================================================
   14. BOOT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  init();
  observeSections();
});
