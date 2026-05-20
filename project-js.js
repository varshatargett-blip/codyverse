/* ═══════════════════════════════════════════════════════════════
   codyVerse Projects Page — script.js
   Features: Theme toggle, Filter, Code tabs, Copy, AOS
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ══════════════════ 1. THEME SYSTEM ══════════════════ */
const initTheme = () => {
  const html = document.documentElement;
  const btn  = document.getElementById('themeToggle');

  /* Respect OS preference on first visit */
  const stored = localStorage.getItem('cv-theme');
  const preferred = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  const initial = stored || preferred;

  html.dataset.theme = initial;

  btn?.addEventListener('click', () => {
    const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
    html.dataset.theme = next;
    localStorage.setItem('cv-theme', next);
  });

  /* Sync with external toggle (if site-wide toggle exists outside this page) */
  window.addEventListener('storage', e => {
    if (e.key === 'cv-theme' && e.newValue) {
      html.dataset.theme = e.newValue;
    }
  });
};

/* ══════════════════ 2. FILTER SYSTEM ══════════════════ */
const initFilter = () => {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards      = document.querySelectorAll('.project-card');
  const catLabels  = document.querySelectorAll('.category-label');
  const grids      = document.querySelectorAll('.projects-grid');
  const emptyState = document.getElementById('emptyState');

  const getCatForFilter = filter => ({
    frontend:  'frontend',
    backend:   'backend',
    fullstack: 'fullstack',
    all:       'all',
  }[filter] ?? 'all');

  const applyFilter = filter => {
    let anyVisible = false;

    cards.forEach(card => {
      const cat = card.dataset.category;
      const show = filter === 'all' || cat === filter;
      card.classList.toggle('hidden', !show);
      if (show) anyVisible = true;
    });

    /* Show/hide category labels based on filter */
    catLabels.forEach(label => {
      const labelCat = label.dataset.category;
      const show = filter === 'all' || labelCat === filter;
      label.style.display = show ? '' : 'none';
    });

    /* Hide empty grids */
    grids.forEach(grid => {
      const hasVisible = [...grid.querySelectorAll('.project-card')]
        .some(c => !c.classList.contains('hidden'));
      grid.style.display = hasVisible ? '' : 'none';
    });

    /* Empty state */
    emptyState && (emptyState.style.display = anyVisible ? 'none' : 'block');
  };

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyFilter(btn.dataset.filter);
    });
  });

  /* Initial state */
  applyFilter('all');
};

/* ══════════════════ 3. CODE TABS ══════════════════ */
const initCodeTabs = () => {
  document.querySelectorAll('.code-box').forEach(box => {
    const tabs   = box.querySelectorAll('.code-tab');
    const pre    = box.querySelector('.code-content');
    const gutter = box.querySelector('.editor-gutter');

    if (!pre) return;

    /* Store original snippet content per tab key */
    const snippets = {
      html: pre.getAttribute('data-html') || pre.innerHTML,
      css:  pre.getAttribute('data-css')  || '',
      js:   pre.getAttribute('data-js')   || '',
    };

    /* Build gutter numbers from line count */
    const buildGutter = content => {
      if (!gutter) return;
      /* Strip HTML tags to count real lines */
      const tmp = document.createElement('div');
      tmp.innerHTML = content;
      const lines = (tmp.textContent || '').split('\n').length;
      gutter.innerHTML = Array.from({ length: lines }, (_, i) =>
        `<div class="gutter-line">${i + 1}</div>`
      ).join('');
    };

    /* Render a tab's snippet */
    const renderTab = key => {
      const content = snippets[key];
      if (content === undefined || content === '') return;
      pre.innerHTML = content;
      buildGutter(content);
    };

    /* Init with first tab (html) */
    renderTab('html');
    buildGutter(snippets.html);

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        renderTab(tab.dataset.tab);

        /* Smooth scroll code editor to top */
        const editor = box.querySelector('.code-editor');
        if (editor) editor.scrollTop = 0;
      });
    });
  });
};

/* ══════════════════ 4. COPY CODE ══════════════════ */
const initCopyBtns = () => {
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.code-box');
      const pre = box?.querySelector('.code-content');
      if (!pre) return;

      /* Get plain text */
      const text = pre.textContent || pre.innerText || '';

      navigator.clipboard.writeText(text.trim())
        .then(() => {
          const span = btn.querySelector('span');
          btn.classList.add('copied');
          if (span) span.textContent = 'Copied!';
          setTimeout(() => {
            btn.classList.remove('copied');
            if (span) span.textContent = 'Copy';
          }, 2000);
        })
        .catch(() => {
          /* Fallback for older browsers */
          const ta = document.createElement('textarea');
          ta.value = text.trim();
          ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          const span = btn.querySelector('span');
          btn.classList.add('copied');
          if (span) span.textContent = 'Copied!';
          setTimeout(() => {
            btn.classList.remove('copied');
            if (span) span.textContent = 'Copy';
          }, 2000);
        });
    });
  });
};

/* ══════════════════ 5. SCROLL ANIMATIONS (AOS) ══════════════════ */
const initScrollAnimations = () => {
  const cards = document.querySelectorAll('[data-aos]');
  if (!cards.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        /* Stagger delay based on position within grid */
        const card  = entry.target;
        const grid  = card.closest('.projects-grid');
        const siblings = grid ? [...grid.querySelectorAll('[data-aos]')] : [];
        const pos   = siblings.indexOf(card);
        const delay = pos >= 0 ? pos * 120 : 0;

        setTimeout(() => {
          card.classList.add('in-view');
        }, delay);

        observer.unobserve(card);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -60px 0px',
  });

  cards.forEach(card => observer.observe(card));
};

/* ══════════════════ 6. GUTTER STYLING ══════════════════ */
const styleGutters = () => {
  /* Inject gutter line CSS if not already done */
  if (document.getElementById('gutter-style')) return;
  const style = document.createElement('style');
  style.id = 'gutter-style';
  style.textContent = `
    .gutter-line {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.7rem;
      line-height: 1.7;
      color: #3d4451;
      text-align: right;
      padding: 0 8px;
      user-select: none;
    }
  `;
  document.head.appendChild(style);
};

/* ══════════════════ 7. HERO PARALLAX ══════════════════ */
const initHeroParallax = () => {
  const orb1 = document.querySelector('.orb-1');
  const orb2 = document.querySelector('.orb-2');
  if (!orb1 || !orb2) return;

  let ticking = false;
  document.addEventListener('mousemove', e => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const cx = (e.clientX / window.innerWidth  - 0.5) * 2;
      const cy = (e.clientY / window.innerHeight - 0.5) * 2;
      orb1.style.transform = `translate(${cx * 20}px, ${cy * 15}px)`;
      orb2.style.transform = `translate(${-cx * 15}px, ${-cy * 10}px)`;
      ticking = false;
    });
  });
};

/* ══════════════════ 8. FILTER BAR SCROLL GLOW ══════════════════ */
const initFilterBarShadow = () => {
  const bar = document.querySelector('.filter-section');
  if (!bar) return;

  const updateShadow = () => {
    if (window.scrollY > 60) {
      bar.style.boxShadow = '0 4px 30px rgba(0,0,0,0.3)';
    } else {
      bar.style.boxShadow = 'none';
    }
  };

  window.addEventListener('scroll', updateShadow, { passive: true });
  updateShadow();
};

/* ══════════════════ 9. CARD TILT EFFECT ══════════════════ */
const initCardTilt = () => {
  const cards = document.querySelectorAll('.project-card');
  const MAX_TILT = 6;

  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect   = card.getBoundingClientRect();
      const cx     = rect.left + rect.width  / 2;
      const cy     = rect.top  + rect.height / 2;
      const dx     = (e.clientX - cx) / (rect.width  / 2);
      const dy     = (e.clientY - cy) / (rect.height / 2);
      const rotX   = -dy * MAX_TILT;
      const rotY   =  dx * MAX_TILT;

      card.style.transform =
        `translateY(-8px) scale(1.01) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      card.style.transition = 'transform 0.08s ease, box-shadow 0.35s ease';
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform 0.45s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.35s ease';
    });
  });
};

/* ══════════════════ INIT ══════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  styleGutters();
  initTheme();
  initFilter();
  initCodeTabs();
  initCopyBtns();
  initScrollAnimations();
  initHeroParallax();
  initFilterBarShadow();
  initCardTilt();
});
