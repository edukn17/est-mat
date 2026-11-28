/* =====================================================================
   EM.ui — maquetación común + widgets interactivos.
   Se carga al FINAL del <body> (después de katex, stats, plot, site).
   Construye: barra superior, menú lateral (desde EM.SITE), índice de la
   página (desde los <h2>), botones anterior/siguiente y casilla de progreso.
   ===================================================================== */
(function (global) {
  'use strict';
  const EM = global.EM = global.EM || {};
  const body = document.body;
  const ROOT = body.dataset.root || '';
  const PAGE = body.dataset.page || '';

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignorar */ } },
  };

  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null) n.append(c.nodeType ? c : document.createTextNode(c));
    return n;
  }
  const $ = (sel, root = document) => typeof sel === 'string' ? root.querySelector(sel) : sel;

  // ---------------- Matemáticas (KaTeX auto-render) ----------------
  function math(root = document.body) {
    if (typeof renderMathInElement !== 'function') return;
    renderMathInElement(root, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
      ],
      throwOnError: false,
      ignoredClasses: ['no-math'],
      macros: {
        '\\P': '\\mathbb{P}', '\\E': '\\mathbb{E}', '\\Var': '\\mathbb{V}\\mathrm{ar}', '\\Cov': '\\mathbb{C}\\mathrm{ov}',
        '\\R': '\\mathbb{R}', '\\iid': '\\overset{\\text{iid}}{\\sim}', '\\ind': '\\perp\\!\\!\\!\\perp',
        '\\1': '\\mathbb{1}', '\\dto': '\\xrightarrow{\\;D\\;}', '\\pto': '\\xrightarrow{\\;P\\;}',
      },
    });
  }
  // KaTeX para una cadena suelta -> HTML
  function tex(s, display = false) {
    if (typeof katex === 'undefined') return s;
    try { return katex.renderToString(s, { displayMode: display, throwOnError: false }); } catch (e) { return s; }
  }

  // ---------------- Navegación ----------------
  const flat = (EM.SITE || []).flatMap(g => g.items.map(it => Object.assign({ group: g.group }, it)));
  const doneKey = id => 'em-done-' + id;

  function buildLayout() {
    const main = document.getElementById('contenido') || document.querySelector('main');
    if (!main) return;
    if (!main.id) main.id = 'contenido';
    main.classList.add('content');

    const idx = flat.findIndex(it => it.id === PAGE);

    const skipLink = el('a', { href: '#' + main.id, class: 'skip-link visually-hidden' }, 'Saltar al contenido');
    const menuBtn = el('button', {
      class: 'icon-btn menu-btn',
      id: 'menu-btn',
      type: 'button',
      'aria-label': 'Abrir menú',
      'aria-expanded': 'false',
      'aria-controls': 'sidenav-drawer',
      html: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    });

    let crumb = null;
    if (idx >= 0 && PAGE !== 'inicio') {
      const parts = flat[idx].title.split(' · ');
      const shortTitle = parts.length > 1 ? parts[0] : flat[idx].title;
      crumb = el('div', { class: 'crumb' },
        el('span', { class: 'crumb-group' }, flat[idx].group),
        el('span', { class: 'crumb-sep', 'aria-hidden': 'true' }, '/'),
        el('span', { class: 'crumb-title' }, shortTitle),
      );
    }
    const readProg = el('div', { class: 'read-progress', 'aria-hidden': 'true' });

    const top = el('header', { class: 'topbar' },
      menuBtn,
      el('a', { class: 'brand', href: ROOT + 'index.html' }, el('span', { class: 'brand-mark' }, 'Σ'), ' Estadística Matemática'),
      crumb,
      el('span', { class: 'spacer' }),
      el('button', {
        class: 'icon-btn',
        id: 'theme-btn',
        type: 'button',
        'aria-label': 'Cambiar tema',
        title: 'Tema claro/oscuro',
        onclick: toggleTheme,
        html: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none"/></svg>',
      }),
      readProg,
    );

    if (!(typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline', 'scroll()'))) {
      const updateReadProgress = () => {
        const docEl = document.documentElement;
        const scrollable = docEl.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        readProg.style.transform = `scaleX(${ratio})`;
      };
      updateReadProgress();
      window.addEventListener('scroll', updateReadProgress, { passive: true });
    }

    const mqMobile = window.matchMedia && matchMedia('(max-width: 900px)');
    function setNavOpen(open) {
      body.classList.toggle('nav-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      main.inert = Boolean(open && mqMobile && mqMobile.matches);
    }
    menuBtn.addEventListener('click', () => setNavOpen(!body.classList.contains('nav-open')));

    const nav = el('nav', { class: 'sidenav', id: 'sidenav-drawer', 'aria-label': 'Secciones de la guía' });
    const groupCounts = [];
    for (const g of EM.SITE || []) {
      const grpEl = el('div', { class: 'nav-group' }, el('span', {}, g.group));
      if (g.items.length > 1) {
        const countEl = el('span', { class: 'nav-count' });
        grpEl.append(countEl);
        groupCounts.push({ countEl, items: g.items });
      }
      nav.append(grpEl);
      for (const it of g.items) {
        const done = store.get(doneKey(it.id)) === '1';
        nav.append(el('a', {
          href: ROOT + it.href,
          class: 'nav-link' + (it.id === PAGE ? ' active' : '') + (done ? ' done' : ''),
          'aria-current': it.id === PAGE ? 'page' : false,
          onclick: () => setNavOpen(false),
        }, el('span', { class: 'nav-check' }, done ? '✓' : ''), it.title));
      }
    }
    function syncNavCounts() {
      for (const { countEl, items } of groupCounts) {
        let n = 0;
        for (const it of items) if (store.get(doneKey(it.id)) === '1') n++;
        countEl.textContent = n + '/' + items.length;
      }
    }
    syncNavCounts();
    const scrim = el('div', { class: 'scrim', onclick: () => setNavOpen(false) });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && body.classList.contains('nav-open')) {
        setNavOpen(false);
        menuBtn.focus();
      }
    });
    mqMobile?.addEventListener?.('change', e => {
      if (!e.matches) {
        setNavOpen(false);
        main.inert = false;
      }
    });

    // índice de la página a partir de los h2
    const heads = [...main.querySelectorAll('h2')];
    let toc = null;
    if (heads.length > 2) {
      toc = el('aside', { class: 'toc' }, el('div', { class: 'toc-title' }, 'En esta página'));
      heads.forEach((h, i) => {
        if (!h.id) h.id = 'sec-' + (i + 1);
        if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
        toc.append(el('a', { href: '#' + h.id }, h.textContent.replace(/\s+/g, ' ')));
      });
    }

    const sentinel = el('div', { class: 'scroll-sentinel', 'aria-hidden': 'true' });
    main.prepend(sentinel);
    const backToTop = el('a', {
      href: '#' + main.id,
      class: 'back-to-top',
      'aria-label': 'Volver arriba',
      title: 'Volver arriba',
      html: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    });
    if ('IntersectionObserver' in window) {
      const bttObs = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const visible = !entry.isIntersecting;
          backToTop.classList.toggle('is-visible', visible);
          if (!visible && document.activeElement === backToTop) {
            if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
            main.focus({ preventScroll: true });
          }
        }
      });
      bttObs.observe(sentinel);
    }
    backToTop.addEventListener('focusout', e => {
      if (!backToTop.classList.contains('is-visible') && !e.relatedTarget) {
        if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
      }
    });

    const shell = el('div', { class: 'shell' });
    main.parentNode.insertBefore(shell, main);
    shell.append(nav, main);
    if (toc) shell.append(toc);
    body.prepend(skipLink, top);
    body.append(backToTop, scrim);

    // anterior / siguiente + progreso
    if (idx >= 0) {
      const foot = el('footer', { class: 'page-foot' });
      const chk = el('input', { type: 'checkbox', id: 'done-chk' });
      chk.checked = store.get(doneKey(PAGE)) === '1';
      chk.addEventListener('change', () => {
        store.set(doneKey(PAGE), chk.checked ? '1' : '0');
        const a = nav.querySelector('.nav-link.active');
        if (a) { a.classList.toggle('done', chk.checked); a.querySelector('.nav-check').textContent = chk.checked ? '✓' : ''; }
        syncNavCounts();
      });
      if (PAGE !== 'inicio') foot.append(el('label', { class: 'done-label' }, chk, ' Marcar esta sección como estudiada'));
      const pn = el('div', { class: 'prevnext' });
      if (idx > 0) pn.append(el('a', { class: 'pn prev', href: ROOT + flat[idx - 1].href }, el('small', {}, '← Anterior'), flat[idx - 1].title));
      else pn.append(el('span'));
      if (idx < flat.length - 1) pn.append(el('a', { class: 'pn next', href: ROOT + flat[idx + 1].href }, el('small', {}, 'Siguiente →'), flat[idx + 1].title));
      foot.append(pn);
      foot.append(el('p', { class: 'foot-credit' }, 'Guía de Estadística Matemática · Eduardo Montenegro'));
      main.append(foot);
    }

    // resaltar sección activa del índice
    if (toc) {
      const links = [...toc.querySelectorAll('a')];
      const supportsSTG = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('scroll-target-group: auto');
      if (supportsSTG) {
        const syncAriaCurrent = () => {
          let cur = null;
          try { cur = toc.querySelector('a:target-current'); } catch (e) { /* ignorar */ }
          links.forEach(l => {
            if (l === cur) l.setAttribute('aria-current', 'true');
            else l.removeAttribute('aria-current');
          });
        };
        syncAriaCurrent();
        document.addEventListener('scrollend', syncAriaCurrent, { passive: true });
      } else if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(entries => {
          entries.forEach(e => {
            if (e.isIntersecting) {
              links.forEach(l => {
                const hit = l.getAttribute('href') === '#' + e.target.id;
                l.classList.toggle('active', hit);
                if (hit) l.setAttribute('aria-current', 'true');
                else l.removeAttribute('aria-current');
              });
            }
          });
        }, { rootMargin: '0px 0px -70% 0px' });
        heads.forEach(h => obs.observe(h));
      }
    }

    // tablas responsivas accesibles por teclado
    let lastHeading = '';
    for (const node of main.querySelectorAll('h2, h3, .table-wrap')) {
      if (node.matches('h2, h3')) {
        lastHeading = node.textContent.replace(/\s+/g, ' ').trim();
        continue;
      }
      if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '0');
      if (!node.hasAttribute('role')) node.setAttribute('role', 'region');
      if (!node.hasAttribute('aria-label') && !node.hasAttribute('aria-labelledby')) {
        const cap = node.querySelector('table caption');
        const capText = cap ? cap.textContent.replace(/\s+/g, ' ').trim() : '';
        node.setAttribute('aria-label', capText || lastHeading || 'Tabla desplazable');
      }
    }
  }

  function getThemeMeta() {
    let meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'color-scheme';
      (document.head || document.documentElement).appendChild(meta);
    }
    return meta;
  }

  function applyTheme(t) {
    const meta = getThemeMeta();
    if (t === 'light' || t === 'dark') {
      document.documentElement.setAttribute('data-theme', t);
      meta.content = t;
    } else {
      document.documentElement.removeAttribute('data-theme');
      meta.content = 'light dark';
    }
  }

  function toggleTheme() {
    const sys = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const cur = document.documentElement.getAttribute('data-theme') || sys;
    const next = cur === 'dark' ? 'light' : 'dark';
    if (next === sys) {
      try { localStorage.removeItem('em-theme'); } catch (e) { /* ignorar */ }
      applyTheme(null);
    } else {
      store.set('em-theme', next);
      applyTheme(next);
    }
    document.dispatchEvent(new Event('em-theme'));
  }

  window.addEventListener('storage', e => {
    if (e.key === 'em-theme') {
      applyTheme(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
      document.dispatchEvent(new Event('em-theme'));
    }
  });

  // ---------------- Widgets ----------------
  // Deslizador con etiqueta y valor. Devuelve {input, value, set(v)}
  function slider(container, o) {
    const host = $(container);
    const out = el('output', { class: 'slider-val' });
    const input = el('input', { type: 'range', min: o.min, max: o.max, step: o.step ?? 1, value: o.value });
    const fmt = o.fmt || (v => v);
    const labelHtml = o.tex ? tex(o.tex) : (o.label || '');
    const wrap = el('label', { class: 'slider' }, el('span', { class: 'slider-label', html: labelHtml }), input, out);
    host.append(wrap);
    function syncSlider() {
      input.style.setProperty('--attr-min', input.min || 0);
      input.style.setProperty('--attr-max', input.max || 100);
      input.style.setProperty('--control-value', input.value);
    }
    const api = {
      input,
      get value() { return parseFloat(input.value); },
      set(v) { input.value = v; syncSlider(); out.textContent = fmt(parseFloat(input.value)); },
    };
    syncSlider();
    out.textContent = fmt(parseFloat(input.value));
    input.addEventListener('input', () => { syncSlider(); out.textContent = fmt(api.value); o.onInput && o.onInput(api.value); });
    return api;
  }
  function button(container, label, onClick, o = {}) {
    const b = el('button', { class: 'btn' + (o.primary ? ' primary' : ''), type: 'button', onclick: onClick }, label);
    $(container).append(b); return b;
  }
  function select(container, o) {
    const s = el('select', {}, ...o.options.map(op => el('option', { value: op.value }, op.label)));
    if (o.value !== undefined) s.value = o.value;
    s.addEventListener('change', () => o.onChange && o.onChange(s.value));
    $(container).append(el('label', { class: 'select' }, el('span', { class: 'slider-label', html: o.tex ? tex(o.tex) : (o.label || '') }), s));
    return s;
  }
  function numberInput(container, o) {
    const i = el('input', { type: 'number', value: o.value, step: o.step ?? 'any', min: o.min, max: o.max });
    i.addEventListener('input', () => o.onInput && o.onInput(parseFloat(i.value)));
    $(container).append(el('label', { class: 'numin' }, el('span', { class: 'slider-label', html: o.tex ? tex(o.tex) : (o.label || '') }), i));
    return i;
  }
  // Caja de lectura de resultados: set(html) re-renderiza math
  function readout(container) {
    const r = el('div', { class: 'readout', 'aria-live': 'polite' });
    $(container).append(r);
    return { el: r, set(html) { r.innerHTML = html; math(r); } };
  }

  // Pregunta de opción múltiple para autoevaluación
  function quiz(container, o) {
    const host = $(container);
    const box = el('div', { class: 'quiz' }, el('div', { class: 'quiz-q', html: o.question }));
    const fb = el('div', { class: 'quiz-fb' });
    o.options.forEach((op, i) => {
      const b = el('button', { class: 'quiz-opt', type: 'button', html: op });
      b.addEventListener('click', () => {
        box.querySelectorAll('.quiz-opt').forEach(x => x.classList.remove('right', 'wrong'));
        const ok = i === o.answer;
        b.classList.add(ok ? 'right' : 'wrong');
        fb.innerHTML = (ok ? '<b>¡Correcto!</b> ' : '<b>No exactamente.</b> ') + (o.explain || '');
        fb.className = 'quiz-fb ' + (ok ? 'ok' : 'no');
        math(fb);
      });
      box.append(b);
    });
    box.append(fb);
    host.append(box);
    math(box);
    return box;
  }
  // Comprobador numérico: el estudiante escribe su resultado
  function numcheck(container, o) {
    const host = $(container);
    const inp = el('input', { type: 'text', inputmode: 'decimal', placeholder: o.placeholder || 'tu respuesta' });
    const fb = el('span', { class: 'numcheck-fb' });
    const btn = el('button', { class: 'btn', type: 'button' }, 'Comprobar');
    btn.addEventListener('click', () => {
      const v = parseFloat(inp.value.replace(',', '.'));
      const tol = o.tol ?? Math.max(1e-3, Math.abs(o.answer) * 0.01);
      if (Number.isNaN(v)) { fb.textContent = 'Escribe un número.'; fb.className = 'numcheck-fb'; return; }
      const ok = Math.abs(v - o.answer) <= tol;
      fb.innerHTML = ok ? '✓ Correcto' : '✗ Revisa' + (o.hint ? ': ' + o.hint : '');
      fb.className = 'numcheck-fb ' + (ok ? 'ok' : 'no');
      math(fb);
    });
    host.append(el('div', { class: 'numcheck' }, el('span', { class: 'numcheck-q', html: o.prompt || '' }), inp, btn, fb));
    math(host);
  }

  // ---------------- Arranque ----------------
  buildLayout();
  // KaTeX se renderiza cuando todo el script síncrono (incluido el de la página) terminó
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => math());
  else setTimeout(() => math(), 0);
  // abrir <details> si la URL apunta a algo dentro
  window.addEventListener('hashchange', openHashTarget);
  setTimeout(openHashTarget, 50);
  function openHashTarget() {
    const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!t) return;
    let p = t; while (p) { if (p.tagName === 'DETAILS') p.open = true; p = p.parentElement; }
  }

  EM.ui = { el, $, math, tex, slider, button, select, numberInput, readout, quiz, numcheck, store, toggleTheme, flat };
})(window);
