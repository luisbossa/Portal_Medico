/* ==========================================================================
   Portal de Médicos — Clínica de Naranjo
   Lógica del navegador. Las páginas las arma el servidor (Express + EJS);
   aquí solo va lo interactivo:
     - Protocolos: búsqueda, filtros por categoría y favoritos
     - Inicio: total de favoritos y acordeones de "Información"
     - Comunes: botón volver arriba y avisos de enlaces sin configurar
   El catálogo llega desde la base de datos en <script id="portal-data">.
   ========================================================================== */

(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktopQuery = window.matchMedia('(min-width: 992px)');
  const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

  // El scroll ocurre dentro del panel principal, no en la ventana
  const scroller = () => $('.shell') || document.scrollingElement;

  const ICONOS_RECURSO = {
    protocolo: 'i-file',
    lineamiento: 'i-file',
    papeleria: 'i-file'
  };

  const TIPOS_RECURSO = {
    protocolo: 'PDF',
    lineamiento: 'Lineamiento',
    papeleria: 'Papelería'
  };

  /* ---------- Utilidades ---------- */
  const normalize = (text) =>
    String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const escapeHTML = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Formato de un archivo guardado en el portal (/docs/...): PDF, Word o Excel
  const FORMATOS = { pdf: 'PDF', doc: 'Word', docx: 'Word', xls: 'Excel', xlsx: 'Excel' };
  const formatoDe = (url) => {
    const m = /^\/docs\/.+\.([a-z0-9]+)$/i.exec(String(url).split(/[?#]/)[0]);
    return m ? FORMATOS[m[1].toLowerCase()] || '' : '';
  };

  // Documento PDF guardado en el portal (/docs/...)
  const isPdf = (url) => /^\/docs\/.+\.pdf$/i.test(String(url).split(/[?#]/)[0]);

  /* ---------- Visor de PDF ----------
     Muestra el documento en una ventana dentro del portal, con botones para
     abrirlo en una pestaña aparte o descargarlo. En pantallas pequeñas (donde
     los navegadores no muestran PDF incrustados) el enlace abre el PDF aparte. */
  const pdfViewer = (() => {
    let dialog;
    function build() {
      dialog = document.createElement('dialog');
      dialog.className = 'pdf-viewer';
      dialog.setAttribute('aria-labelledby', 'pdfViewerTitle');
      dialog.innerHTML = `
        <div class="pdf-viewer__card">
          <header class="pdf-viewer__head">
            <span class="pdf-viewer__icon">${icon('i-file')}</span>
            <h2 class="pdf-viewer__title" id="pdfViewerTitle"></h2>
            <a class="pdf-viewer__btn" data-pdf-tab target="_blank" rel="noopener">${icon('i-arrow-ur')}<span>Abrir aparte</span></a>
            <a class="pdf-viewer__btn" data-pdf-download download><span>Descargar</span></a>
            <button type="button" class="pdf-viewer__close" data-pdf-close aria-label="Cerrar">${icon('i-x')}</button>
          </header>
          <iframe class="pdf-viewer__frame" title="Vista previa del documento"></iframe>
        </div>`;
      document.body.appendChild(dialog);
      $('[data-pdf-close]', dialog).addEventListener('click', close);
      dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); }); // clic fuera
      dialog.addEventListener('close', () => { $('iframe', dialog).src = 'about:blank'; });
    }
    function open(url, title) {
      if (!dialog) build();
      $('.pdf-viewer__title', dialog).textContent = title;
      $('[data-pdf-tab]', dialog).href = url;
      $('[data-pdf-download]', dialog).href = url;
      $('iframe', dialog).src = url + '#view=FitH';
      dialog.showModal();
      $('[data-pdf-close]', dialog).focus();
    }
    function close() { if (dialog && dialog.open) dialog.close(); }
    return {
      canPreview: () => typeof HTMLDialogElement === 'function' && window.matchMedia('(min-width: 768px)').matches,
      open
    };
  })();

  const icon = (id, extra = '') =>
    `<svg class="icon ${extra}" aria-hidden="true"><use href="#${id}"/></svg>`;

  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  function scrollToEl(el, block = 'start') {
    if (el) el.scrollIntoView({ behavior: scrollBehavior, block });
  }

  function readPortalData() {
    const el = $('#portal-data');
    if (!el) return null;
    try {
      return JSON.parse(el.textContent);
    } catch (e) {
      return null;
    }
  }

  /* ---------- Aviso flotante ---------- */
  let toastTimer;
  function toast(message) {
    let el = $('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    const wasVisible = el.classList.contains('is-visible');
    el.textContent = message;
    el.classList.add('is-visible');
    if (wasVisible) { // otro mensaje mientras se ve: pequeño rebote para notar el cambio
      el.classList.remove('is-bump');
      void el.offsetWidth; // reinicia la animación
      el.classList.add('is-bump');
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  // Enlaces externos aún sin dirección (href="#"): avisar en vez de abrir el portal en otra pestaña
  function initPendingLinks() {
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href="#"][target="_blank"]');
      if (!link) return;
      event.preventDefault();
      toast('Este enlace aún no está configurado.');
    });
  }

  /* ---------- Botón volver arriba ---------- */
  function initToTop() {
    const toTop = $('#toTop');
    if (!toTop) return;
    let ticking = false;
    const update = () => {
      toTop.classList.toggle('is-visible', scroller().scrollTop > 700);
      ticking = false;
    };
    scroller().addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    toTop.addEventListener('click', () => scroller().scrollTo({ top: 0, behavior: scrollBehavior }));
    update();
  }

  /* ======================================================================
     FAVORITOS (se guardan en este navegador)
     ====================================================================== */
  const FAV_KEY = 'portal-naranjo-favoritos';

  function loadFavorites() {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveFavorites(set) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(set)));
    } catch (e) { /* almacenamiento no disponible: los favoritos duran solo esta sesión */ }
  }

  /* ======================================================================
     VISTOS RECIENTEMENTE (se guardan en este navegador)
     Lista de { id, at }, del más reciente al más antiguo.
     ====================================================================== */
  const RECENT_KEY = 'portal-naranjo-recientes';
  const RECENT_MAX = 8;

  function loadRecents() {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY));
      return Array.isArray(list) ? list.filter((r) => r && typeof r.id === 'string') : [];
    } catch (e) {
      return [];
    }
  }

  function saveRecents(list) {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  /* ======================================================================
     BIBLIOTECA DE PROTOCOLOS (página principal, /)
     Filtros en la dirección: /?q=dengue&categoria=infecciosas
     ====================================================================== */
  function initLibrary() {
    const grid = $('#protocolGrid');
    const data = readPortalData();
    if (!grid || !data) return;

    const CATEGORIAS = data.categorias || {};
    const PROTOCOLOS = data.protocolos || [];
    const SPECIAL = ['todas', 'favoritos', 'recientes', 'novedades'];
    const existe = new Set(PROTOCOLOS.map((p) => p.id));
    const NOVEDADES = PROTOCOLOS.filter((p) => p.novedad).length;

    // Estado inicial desde la dirección
    const params = new URLSearchParams(location.search);
    const initialCategory = params.get('categoria');
    const state = {
      query: (params.get('q') || '').trim(),
      category: initialCategory && (CATEGORIAS[initialCategory] || SPECIAL.includes(initialCategory)) ? initialCategory : 'todas',
      expanded: null, // categoría con el submenú abierto en la barra lateral
      favorites: new Set(loadFavorites()),
      recents: loadRecents().filter((r) => existe.has(r.id)) // sin protocolos que ya se eliminaron
    };
    if (state.category === 'novedades' && !NOVEDADES) state.category = 'todas';
    const recentRank = () => new Map(state.recents.map((r, i) => [r.id, i]));

    // Al abrir un documento de un protocolo: pasa al primer lugar de los recientes
    function addRecent(id) {
      state.recents = [{ id, at: Date.now() }, ...state.recents.filter((r) => r.id !== id)].slice(0, RECENT_MAX);
      saveRecents(state.recents);
    }
    if (CATEGORIAS[state.category]) state.expanded = state.category;

    const searchInput = $('#librarySearch');
    if (searchInput) searchInput.value = state.query;

    // Palabras indexadas de cada protocolo para la búsqueda
    const searchIndex = new Map(PROTOCOLOS.map((p) => [
      p.id,
      normalize([
        p.titulo,
        p.claves,
        (CATEGORIAS[p.categoria] || {}).nombre,
        (p.recursos || []).map((r) => r.texto).join(' ')
      ].join(' ')).split(/[^a-z0-9.]+/).filter(Boolean)
    ]));

    function matches(p) {
      if (state.category === 'favoritos' && !state.favorites.has(p.id)) return false;
      if (state.category === 'recientes' && !state.recents.some((r) => r.id === p.id)) return false;
      if (state.category === 'novedades' && !p.novedad) return false;
      if (!SPECIAL.includes(state.category) && p.categoria !== state.category) return false;

      // Cada palabra buscada debe coincidir con el inicio de alguna palabra del protocolo
      const words = normalize(state.query).split(/[^a-z0-9.]+/).filter(Boolean);
      const tokens = searchIndex.get(p.id);
      return words.every((word) => tokens.some((token) => token.startsWith(word)));
    }

    // En «Vistos recientemente» el orden es del más reciente al más antiguo
    function getResults() {
      const list = PROTOCOLOS.filter(matches);
      if (state.category !== 'recientes') return list;
      const rank = recentRank();
      return list.sort((a, b) => rank.get(a.id) - rank.get(b.id));
    }
    const countByCategory = (key) => PROTOCOLOS.filter((p) => p.categoria === key).length;

    // Mantiene la dirección al día (recargar o compartir el enlace conserva el filtro)
    function syncURL() {
      const next = new URLSearchParams();
      if (state.query) next.set('q', state.query);
      if (state.category !== 'todas') next.set('categoria', state.category);
      const qs = next.toString();
      const url = location.pathname + (qs ? '?' + qs : '');
      if (url !== location.pathname + location.search) history.replaceState(null, '', url);
    }

    /* ---------- Tarjetas ---------- */
    // Atributos de un enlace a documento ("#" = documento aún no cargado)
    function linkAttrs(r, tipo) {
      const url = r.url || '#';
      const isPending = url === '#';
      const external = !isPending && !url.startsWith('#');
      const pdf = !isPending && isPdf(url);
      const descarga = !isPending && !pdf && Boolean(formatoDe(url)); // Word / Excel: para llenar
      return [
        `href="${escapeHTML(url)}"`,
        `data-tipo="${tipo}"`,
        isPending ? 'data-pending' : '',
        pdf ? 'data-pdf' : '',
        descarga ? 'download' : '',
        (external || pdf) && !descarga ? 'target="_blank" rel="noopener"' : ''
      ].join(' ');
    }

    function resourceHTML(r) {
      const tipo = ICONOS_RECURSO[r.tipo] ? r.tipo : 'protocolo';
      const formato = formatoDe(r.url);
      const pendiente = !r.url || r.url === '#';
      const ayuda = pendiente ? 'Aún no se ha cargado'
        : formato && formato !== 'PDF' ? `Descargar (${formato})` : TIPOS_RECURSO[tipo];
      return `
        <li>
          <a ${linkAttrs(r, tipo)} title="${ayuda}">
            <span class="doc__res-icon">${icon(ICONOS_RECURSO[tipo])}</span>
            <span class="doc__res-text">${escapeHTML(r.texto)}</span>
            ${r.conFormato && (formato || pendiente) ? `<span class="doc__fmt" data-fmt="${pendiente ? 'pendiente' : formato.toLowerCase()}">${pendiente ? 'Pendiente' : formato}</span>` : ''}
          </a>
        </li>`;
    }

    // Orden de los documentos: en el orden de TIPOS_RECURSO
    const ORDEN_TIPOS = Object.keys(TIPOS_RECURSO);
    function sortResources(list = []) {
      const rank = (r) => { const i = ORDEN_TIPOS.indexOf(r.tipo); return i < 0 ? ORDEN_TIPOS.length : i; };
      return list.slice().sort((a, b) => rank(a) - rank(b));
    }

    // Tarjeta general (p. ej. enfermedades de declaración obligatoria): ocupa toda la fila
    // y en vez de «Abrir guía» tiene dos botones que despliegan sus listas de documentos
    function generalHTML(p, cat, fav) {
      const recursos = p.recursos || [];
      const paneles = [
        { tipo: 'lineamiento', boton: 'Lineamientos', lista: recursos.filter((r) => r.tipo === 'lineamiento') },
        { tipo: 'papeleria', boton: 'Papelería', lista: recursos.filter((r) => r.tipo === 'papeleria') }
      ].filter((x) => x.lista.length);
      const otros = sortResources(recursos.filter((r) => r.tipo !== 'lineamiento' && r.tipo !== 'papeleria'));
      const pid = `p-${escapeHTML(p.id)}`;
      return `
        <article class="doc protocol doc--general" id="${pid}" data-id="${escapeHTML(p.id)}" data-categoria="${escapeHTML(p.categoria)}" data-color="${escapeHTML(cat.color || 'celeste')}">
          <span class="doc__icon" aria-hidden="true">${icon(p.icono || cat.icono)}</span>
          <div class="doc__body">
            <p class="doc__meta">
              <span class="doc__tag">${escapeHTML(cat.nombre)}</span>
              <span>${plural(recursos.length, 'documento', 'documentos')}</span>
              ${p.novedad ? `<span class="doc__new doc__new--${p.novedad}">${p.novedad === 'nuevo' ? 'Nuevo' : 'Actualizado'}</span>` : ''}
            </p>
            <h4 class="doc__title">${escapeHTML(p.titulo)}</h4>
            ${otros.length ? `<ul class="doc__res" aria-label="Documentos de apoyo">${otros.map(resourceHTML).join('')}</ul>` : ''}
            <div class="doc__toggles">
              ${paneles.map((x) => `
                <button type="button" class="doc__cta doc__toggle" aria-expanded="false" aria-controls="${pid}-${x.tipo}">
                  ${x.boton} <span class="doc__toggle-n">${x.lista.length}</span> ${icon('i-chevron', 'doc__toggle-chev')}
                </button>`).join('')}
            </div>
            ${paneles.map((x) => `
              <div class="doc__panel" id="${pid}-${x.tipo}" hidden>
                ${x.lista.length > 8 ? `
                <label class="doc__filter">
                  ${icon('i-search')}
                  <span class="visually-hidden">Filtrar ${x.boton.toLowerCase()}</span>
                  <input type="search" placeholder="Filtrar ${x.boton.toLowerCase()}… (p. ej. dengue, rabia)" autocomplete="off" data-panel-filter>
                </label>` : ''}
                <div class="doc__groups doc__groups--${x.tipo}">${panelGroupsHTML(x.lista)}</div>
                <p class="doc__panel-empty" hidden>No hay documentos que coincidan.</p>
              </div>`).join('')}
          </div>
          <button class="protocol__fav" type="button" aria-pressed="${fav}"
            aria-label="${fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}: ${escapeHTML(p.titulo)}">
            ${icon('i-star')}
          </button>
        </article>`;
    }
    // Lista de un panel: en orden alfabético y agrupada por enfermedad
    // (el texto «Dengue · Protocolo…» se agrupa bajo «Dengue»)
    const alfabetico = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true });
    function panelGroupsHTML(lista) {
      const grupos = new Map();
      lista.forEach((r) => {
        const i = r.texto.indexOf(' · ');
        const grupo = i > 0 ? r.texto.slice(0, i) : '';
        const nombre = i > 0 ? r.texto.slice(i + 3) : r.texto;
        if (!grupos.has(grupo)) grupos.set(grupo, []);
        grupos.get(grupo).push({ ...r, nombre });
      });
      return [...grupos.keys()].sort(alfabetico).map((grupo) => {
        const docs = grupos.get(grupo).sort((a, b) => alfabetico(a.nombre, b.nombre) || alfabetico(formatoDe(b.url), formatoDe(a.url)));
        return `
          <section class="doc__group" data-filter-text="${escapeHTML(normalize(grupo + ' ' + docs.map((d) => d.nombre).join(' ')))}">
            ${grupo ? `<h5 class="doc__group-title">${escapeHTML(grupo)}</h5>` : ''}
            <ul class="doc__panel-list">${docs.map((d) => resourceHTML({ ...d, texto: d.nombre, conFormato: true })).join('')}</ul>
          </section>`;
      }).join('');
    }

    const esGeneral = (p) => (p.recursos || []).some((r) => r.tipo === 'lineamiento' || r.tipo === 'papeleria');

    // Tarjeta de un protocolo: categoría, título, documentos de apoyo y enlace a la guía
    function docHTML(p) {
      const cat = CATEGORIAS[p.categoria] || { nombre: '', icono: 'i-file' };
      const fav = state.favorites.has(p.id);
      if (esGeneral(p)) return generalHTML(p, cat, fav);
      const recursos = p.recursos || [];
      const guia = recursos.find((r) => r.tipo === 'protocolo');
      const apoyo = sortResources(recursos.filter((r) => r !== guia));
      return `
        <article class="doc protocol" id="p-${escapeHTML(p.id)}" data-id="${escapeHTML(p.id)}" data-categoria="${escapeHTML(p.categoria)}" data-color="${escapeHTML(cat.color || 'celeste')}">
          <span class="doc__icon" aria-hidden="true">${icon(p.icono || cat.icono)}</span>
          <div class="doc__body">
            <p class="doc__meta">
              <span class="doc__tag">${escapeHTML(cat.nombre)}</span>
              <span>${plural(recursos.length, 'documento', 'documentos')}</span>
              ${p.novedad ? `<span class="doc__new doc__new--${p.novedad}">${p.novedad === 'nuevo' ? 'Nuevo' : 'Actualizado'}</span>` : ''}
            </p>
            <h4 class="doc__title">${escapeHTML(p.titulo)}</h4>
            ${apoyo.length ? `<ul class="doc__res" aria-label="Documentos de apoyo">${apoyo.map(resourceHTML).join('')}</ul>` : ''}
            ${guia ? `<a class="doc__cta" ${linkAttrs(guia, 'protocolo')} title="${escapeHTML(guia.texto)}">Abrir guía ${icon('i-arrow-ur')}</a>` : ''}
          </div>
          <button class="protocol__fav" type="button" aria-pressed="${fav}"
            aria-label="${fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}: ${escapeHTML(p.titulo)}">
            ${icon('i-star')}
          </button>
        </article>`;
    }

    // Un solo grupo con la lista tal cual (recientes: en orden de consulta)
    function flatHTML(list, titulo, icono) {
      if (!list.length) return '';
      return `
        <section class="doc-group" aria-label="${escapeHTML(titulo)}">
          <header class="doc-group__head">
            <span class="doc-group__icon">${icon(icono)}</span>
            <h3 class="doc-group__title">${escapeHTML(titulo)}</h3>
            <span class="doc-group__count">${plural(list.length, 'protocolo', 'protocolos')}</span>
          </header>
          <div class="doc-group__list">${list.map(docHTML).join('')}</div>
        </section>`;
    }

    // Lista agrupada por categoría (en el orden de las categorías)
    function libraryHTML(list) {
      if (state.category === 'recientes') return flatHTML(list, 'Vistos recientemente', 'i-clock');
      return Object.keys(CATEGORIAS).map((key) => {
        const items = list.filter((p) => p.categoria === key);
        if (!items.length) return '';
        const cat = CATEGORIAS[key];
        return `
          <section class="doc-group" aria-label="${escapeHTML(cat.nombre)}">
            <header class="doc-group__head">
              <span class="doc-group__icon">${icon(cat.icono)}</span>
              <h3 class="doc-group__title">${escapeHTML(cat.nombre)}</h3>
              <span class="doc-group__count">${plural(items.length, 'protocolo', 'protocolos')}</span>
            </header>
            <div class="doc-group__list">${items.map(docHTML).join('')}</div>
          </section>`;
      }).join('');
    }

    /* ---------- Barra lateral de categorías ---------- */
    function renderCategories() {
      const list = $('#categoryFilters');
      if (!list) return;

      const items = [
        { key: 'todas', nombre: 'Todas', total: PROTOCOLOS.length, icono: 'i-grid' },
        { key: 'favoritos', nombre: 'Mis favoritos', total: state.favorites.size, icono: 'i-star' },
        { key: 'recientes', nombre: 'Vistos recientemente', total: state.recents.length, icono: 'i-clock' },
        ...(NOVEDADES ? [{ key: 'novedades', nombre: 'Novedades', total: NOVEDADES, icono: 'i-sparkle' }] : []),
        ...Object.keys(CATEGORIAS).map((key) => ({
          key,
          nombre: CATEGORIAS[key].nombre,
          total: countByCategory(key),
          icono: CATEGORIAS[key].icono,
          color: CATEGORIAS[key].color,
          protocolos: PROTOCOLOS.filter((p) => p.categoria === key)
        }))
      ];

      // La lista se crea una sola vez; después solo se actualizan clases y totales
      // para que las transiciones CSS se vean. Cada categoría despliega sus protocolos.
      if (!list.children.length) {
        list.innerHTML = items.map((item) => `
          <li class="dept${item.protocolos ? ' dept--group' : ''}">
            <button type="button" data-category="${escapeHTML(item.key)}"${item.color ? ` data-color="${escapeHTML(item.color)}"` : ''}>
              <span>${icon(item.icono, 'dept__icon')}${escapeHTML(item.nombre)}</span>
              <span class="count"></span>
              ${item.protocolos ? icon('i-chevron', 'dept__chevron') : ''}
            </button>
            ${item.protocolos ? `
              <div class="dept__sub"><ul>
                ${item.protocolos.map((p) => `<li><a href="#p-${escapeHTML(p.id)}" data-goto="${escapeHTML(p.id)}"><span class="dept__sub-text">${escapeHTML(p.titulo)}</span>${icon('i-chevron', 'dept__sub-arrow')}</a></li>`).join('')}
              </ul></div>` : ''}
          </li>`).join('');
      }

      items.forEach((item) => {
        const btn = $(`[data-category="${item.key}"]`, list);
        if (!btn) return;
        const active = state.category === item.key;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
        if (item.protocolos) btn.setAttribute('aria-expanded', String(state.expanded === item.key));
        $('.count', btn).textContent = item.total;
      });
    }

    /* --- Render con transición ---
       1) el bloque actual se desvanece (.is-leaving, transición CSS)
       2) se reemplazan las tarjetas
       3) las nuevas entran escalonadas (.is-entering, animación CSS) */
    const LEAVE_MS = 180;
    let renderToken = 0;

    function renderLibrary({ animate = true } = {}) {
      const token = ++renderToken;
      updateLibraryMeta();

      const swap = () => {
        if (token !== renderToken) return; // llegó un filtro más nuevo
        const restore = keepSidebarInPlace();
        paintCards(animate);
        grid.classList.remove('is-leaving');
        restore();
      };

      if (!animate || prefersReducedMotion || !grid.children.length) {
        swap();
        return;
      }

      grid.classList.add('is-leaving');
      setTimeout(swap, LEAVE_MS);
    }

    /* --- La barra lateral no se mueve al filtrar ---
       Si la lista ya se había recorrido hacia abajo (barra lateral fija),
       al cambiar los resultados el panel vuelve justo al inicio de la lista. */
    function keepSidebarInPlace() {
      const shell = scroller();
      const library = $('.library');
      const filters = $('.filters');
      if (!shell || !library || !filters || getComputedStyle(filters).position !== 'sticky') return () => {};

      const stickyTop = parseFloat(getComputedStyle(filters).top) || 0;
      const target = library.getBoundingClientRect().top - shell.getBoundingClientRect().top + shell.scrollTop - stickyTop;
      if (shell.scrollTop <= target) return () => {};

      return () => shell.scrollTo({ top: target, behavior: 'instant' });
    }

    function paintCards(animate) {
      const results = getResults();
      grid.innerHTML = libraryHTML(results);
      if (animate) {
        $$('.doc-group__head, .protocol', grid).forEach((card, i) => {
          card.style.setProperty('--i', Math.min(i, 10));
          card.classList.add('is-entering');
          card.addEventListener('animationend', () => card.classList.remove('is-entering'), { once: true });
        });
      }

      const empty = $('#emptyState');
      if (empty) empty.hidden = results.length > 0;
    }

    // Contador, mensaje vacío y dirección (se actualizan sin esperar)
    function updateLibraryMeta() {
      const results = getResults();
      const empty = $('#emptyState');
      if (empty) {
        if (results.length > 0) empty.hidden = true;
        const msg = $('p', empty);
        if (state.category === 'favoritos' && !state.query && state.favorites.size === 0) {
          msg.innerHTML = '<strong>Aún no tienes favoritos.</strong><br>Pulsa la estrella de un protocolo para tenerlo siempre a mano.';
        } else if (state.category === 'recientes' && !state.query && state.recents.length === 0) {
          msg.innerHTML = '<strong>Aún no has abierto ningún protocolo.</strong><br>Los últimos que consultes aparecerán aquí.';
        } else {
          msg.innerHTML = '<strong>No hay protocolos que coincidan.</strong><br>Prueba con otra palabra, una sigla (HTA, DM2) o quita los filtros.';
        }
      }

      const counter = $('#resultCount');
      if (counter) {
        const n = results.length;
        const filtered = state.query || state.category !== 'todas';
        counter.innerHTML = filtered
          ? `<strong>${n}</strong> ${n === 1 ? 'protocolo encontrado' : 'protocolos encontrados'}${state.query ? ` para ${escapeHTML(state.query)}` : ''}`
          : `<strong>${n}</strong> protocolos disponibles`;
        $('#clearFilters').hidden = !filtered;
        const clearRecents = $('#clearRecents');
        if (clearRecents) clearRecents.hidden = !(state.category === 'recientes' && state.recents.length > 0);
      }

      syncURL();
    }

    function update(options) {
      renderCategories();
      renderLibrary(options);
    }

    function setQuery(value) {
      state.query = value;
      if (searchInput && searchInput.value !== value) searchInput.value = value;
    }

    function highlightCard(id) {
      const card = $('#p-' + CSS.escape(id));
      if (!card) return;
      scrollToEl(card, 'center');
      card.classList.add('is-highlighted');
      setTimeout(() => card.classList.remove('is-highlighted'), 2000);
    }

    /* ---------- Eventos ---------- */
    $('#categoryFilters').addEventListener('click', (event) => {
      // Protocolo dentro de una categoría desplegada: lleva a su tarjeta
      const goto = event.target.closest('[data-goto]');
      if (goto) {
        event.preventDefault();
        highlightCard(goto.dataset.goto);
        return;
      }

      const btn = event.target.closest('[data-category]');
      if (!btn) return;
      const key = btn.dataset.category;

      // Clic en la categoría ya elegida: solo abre o esconde su submenú
      if (key === state.category) {
        if (CATEGORIAS[key]) {
          state.expanded = state.expanded === key ? null : key;
          renderCategories();
        }
        return;
      }

      state.category = key;
      state.expanded = CATEGORIAS[key] ? key : null;
      update();
      if (!desktopQuery.matches) scrollToEl($('.library'));
    });

    $('#clearFilters').addEventListener('click', () => {
      state.category = 'todas';
      state.expanded = null;
      setQuery('');
      update();
    });

    const clearRecentsBtn = $('#clearRecents');
    if (clearRecentsBtn) {
      clearRecentsBtn.addEventListener('click', () => {
        state.recents = [];
        saveRecents(state.recents);
        update();
        toast('Historial borrado');
      });
    }

    // Favoritos y documentos dentro de las tarjetas
    grid.addEventListener('click', (event) => {
      const favBtn = event.target.closest('.protocol__fav');
      if (favBtn) {
        const card = favBtn.closest('.protocol');
        const id = card.dataset.id;
        const added = !state.favorites.has(id);
        if (added) state.favorites.add(id); else state.favorites.delete(id);
        saveFavorites(state.favorites);

        if (state.category === 'favoritos') {
          update(); // la tarjeta debe salir de la lista
        } else {
          // Solo se actualiza la estrella, sin reordenar (evita saltos bajo el cursor)
          const title = $('.doc__title', card).textContent;
          favBtn.setAttribute('aria-pressed', String(added));
          favBtn.setAttribute('aria-label', `${added ? 'Quitar de favoritos' : 'Agregar a favoritos'}: ${title}`);
          renderCategories();
        }
        toast(added ? 'Agregado a tus favoritos' : 'Quitado de tus favoritos');
        return;
      }

      // Tarjeta general: «Lineamientos» / «Papelería» abren su lista (una a la vez)
      const toggle = event.target.closest('.doc__toggle');
      if (toggle) {
        const card = toggle.closest('.doc--general');
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        $$('.doc__toggle', card).forEach((btn) => {
          const show = btn === toggle && open;
          btn.setAttribute('aria-expanded', String(show));
          const panel = document.getElementById(btn.getAttribute('aria-controls'));
          if (panel) panel.hidden = !show;
        });
        return;
      }

      const pending = event.target.closest('[data-pending]');
      if (pending) {
        event.preventDefault();
        toast('Este documento aún no se ha cargado en el portal.');
        return;
      }

      // Documento abierto: pasa a «Vistos recientemente» (la lista se reordena al volver a esa vista)
      const docLink = event.target.closest('.protocol a[href]');
      if (docLink) {
        const id = docLink.closest('.protocol').dataset.id;
        addRecent(id);
        renderCategories();
        // PDF del portal: vista previa dentro de la página (en pantallas pequeñas se abre aparte)
        if (docLink.hasAttribute('data-pdf') && pdfViewer.canPreview() && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
          event.preventDefault();
          const textEl = docLink.querySelector('.doc__res-text');
          const title = textEl ? textEl.textContent.trim() : $('.doc__title', docLink.closest('.protocol')).textContent;
          pdfViewer.open(docLink.getAttribute('href'), title);
        }
      }
    });

    // Filtro de la lista de lineamientos (dentro de la tarjeta general)
    grid.addEventListener('input', (event) => {
      const input = event.target.closest('[data-panel-filter]');
      if (!input) return;
      const panel = input.closest('.doc__panel');
      const words = normalize(input.value).split(/\s+/).filter(Boolean);
      let visibles = 0;
      $$('.doc__group', panel).forEach((g) => {
        const show = words.every((w) => g.dataset.filterText.includes(w));
        g.hidden = !show;
        if (show) visibles += 1;
      });
      $('.doc__panel-empty', panel).hidden = visibles > 0;
    });

    // Buscador: filtra mientras se escribe (sin recargar la página)
    if (searchInput) {
      let debounce;
      searchInput.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          setQuery(searchInput.value.trim());
          renderLibrary();
        }, 220);
      });
      $('#librarySearchForm').addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(debounce);
        const value = searchInput.value.trim();
        if (value !== state.query) {
          setQuery(value);
          renderLibrary();
        }
      });
    }

    update({ animate: false });
  }

  /* ---------- Acordeones (Información) ----------
     <details> abre y cierra de golpe; aquí se anima la altura del contenido
     en ambos sentidos. Al cerrar, [open] se quita cuando termina la animación. */
  function initAccordions() {
    $$('.accordion').forEach((details) => {
      const summary = $('summary', details);
      const body = $('.accordion__body', details);
      if (!summary || !body) return;

      // Contenedor sin padding: su altura se puede animar desde 0
      const panel = document.createElement('div');
      panel.className = 'accordion__panel';
      body.parentNode.insertBefore(panel, body);
      panel.appendChild(body);

      const timing = { duration: 320, easing: 'cubic-bezier(.2, .7, .2, 1)' };
      let animation = null;
      let fallback = null;
      // Termina la animación aunque el navegador no avise (pestaña en segundo plano, etc.)
      const settle = (fn) => {
        clearTimeout(fallback);
        let done = false;
        const current = animation;
        const run = () => {
          if (done) return;
          done = true;
          clearTimeout(fallback);
          fn();
          current.cancel(); // quita el efecto: queda la altura natural
        };
        current.onfinish = run;
        fallback = setTimeout(run, timing.duration + 80);
      };

      summary.addEventListener('click', (event) => {
        if (prefersReducedMotion) return; // comportamiento normal, sin animación
        event.preventDefault();

        const from = animation ? panel.getBoundingClientRect().height : null;
        if (animation) { animation.onfinish = null; animation.cancel(); }
        clearTimeout(fallback);
        const closing = details.open && !details.classList.contains('is-closing');

        if (closing) {
          details.classList.add('is-closing');
          const start = from !== null ? from : panel.offsetHeight;
          animation = panel.animate([
            { height: start + 'px', opacity: 1 },
            { height: '0px', opacity: 0 }
          ], timing);
          settle(() => {
            details.open = false;
            details.classList.remove('is-closing');
            animation = null;
          });
        } else {
          details.classList.remove('is-closing');
          details.open = true;
          const end = panel.offsetHeight;
          animation = panel.animate([
            { height: (from !== null ? from : 0) + 'px', opacity: from !== null ? 1 : 0 },
            { height: end + 'px', opacity: 1 }
          ], timing);
          settle(() => { animation = null; });
        }
      });
    });
  }

  /* ---------- Ventana de acceso al panel (botón "Ingresar") ----------
     1) al abrir se pide a /admin/sesion el token del formulario
        (si ya hay sesión iniciada, se va directo al panel)
     2) el formulario se envía con fetch; si es correcto, se entra al panel
     Sin <dialog> o si algo falla, el botón lleva a la página /admin/login. */
  function initLoginModal() {
    const opener = $('[data-login-open]');
    const dialog = $('#loginModal');
    if (!opener || !dialog || typeof dialog.showModal !== 'function') return;

    const form = $('[data-login-form]', dialog);
    const tokenInput = $('input[name="_csrf"]', form);
    const userInput = $('input[name="usuario"]', form);
    const passInput = $('input[name="clave"]', form);
    const errorBox = $('[data-login-error]', dialog);
    const submitBtn = $('[data-login-submit]', dialog);
    const submitLabel = $('[data-login-label]', dialog);
    const toggle = $('[data-login-toggle]', dialog);
    const JSON_HEADERS = { Accept: 'application/json' };

    const showError = (message) => {
      $('p', errorBox).textContent = message;
      if (window.motion) window.motion.show(errorBox); else errorBox.hidden = false;
      form.classList.remove('is-shaking');
      void form.offsetWidth; // reinicia la animación
      if (!prefersReducedMotion) form.classList.add('is-shaking');
    };
    const clearError = () => { if (window.motion) window.motion.hide(errorBox); else errorBox.hidden = true; };

    const setBusy = (busy) => {
      submitBtn.setAttribute('aria-busy', String(busy));
      submitLabel.textContent = busy ? 'Entrando…' : 'Entrar al panel';
    };

    async function fetchSession() {
      const res = await fetch('/admin/sesion', { headers: JSON_HEADERS, credentials: 'same-origin' });
      if (!res.ok) throw new Error('sesion');
      return res.json();
    }

    async function open(event) {
      event.preventDefault();
      try {
        const data = await fetchSession();
        if (data.autenticado) {
          location.href = '/admin';
          return;
        }
        tokenInput.value = data.csrf;
      } catch (e) {
        location.href = opener.href; // sin conexión con el panel: página de acceso
        return;
      }
      clearError();
      setBusy(false);
      dialog.classList.remove('is-closing');
      dialog.showModal();
      (userInput.value ? passInput : userInput).focus();
    }

    function close() {
      if (!dialog.open || dialog.classList.contains('is-closing')) return;
      if (prefersReducedMotion) { dialog.close(); return; }
      dialog.classList.add('is-closing');
      setTimeout(() => {
        dialog.classList.remove('is-closing');
        dialog.close();
      }, 180);
    }

    async function submit(event, retried = false) {
      event.preventDefault();
      clearError();
      if (!userInput.value.trim() || !passInput.value) {
        showError('Escribe el usuario y la contraseña.');
        (userInput.value.trim() ? passInput : userInput).focus();
        return;
      }

      setBusy(true);
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: JSON_HEADERS,
          credentials: 'same-origin',
          body: new URLSearchParams(new FormData(form))
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok && data.ok) {
          submitLabel.textContent = 'Listo, entrando…';
          location.href = data.redirect || '/admin';
          return;
        }
        // Token vencido: se usa el nuevo y se reintenta una vez sin molestar al usuario
        if (res.status === 403 && data.csrf && !retried) {
          tokenInput.value = data.csrf;
          return submit(event, true);
        }
        setBusy(false);
        showError(data.error || 'No se pudo iniciar sesión. Inténtalo de nuevo.');
        passInput.select();
      } catch (e) {
        setBusy(false);
        showError('No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.');
      }
    }

    opener.addEventListener('click', open);
    form.addEventListener('submit', submit);
    $('[data-login-close]', dialog).addEventListener('click', close);

    // Escape y clic fuera de la tarjeta cierran con animación
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });

    toggle.addEventListener('click', () => {
      const show = passInput.type === 'password';
      passInput.type = show ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(show));
      toggle.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
      passInput.focus();
    });
  }

  /* ---------- Barra lateral sin scroll propio ----------
     La barra lateral muestra todo su contenido, aunque se abran submenús.
     Si cabe en la pantalla queda fija arriba; si es más alta, se fija por
     su borde inferior, así al bajar se termina de ver completa. */
  function initSidebarFit() {
    const filters = $('.filters');
    if (!filters) return;
    const shell = scroller();
    const TOP = 44;   // separación con el borde superior del panel (igual que en sections.css)
    const GAP = 16;   // separación con el borde inferior

    const fit = () => {
      if (getComputedStyle(filters).position !== 'sticky') { filters.style.top = ''; return; }
      const view = shell.clientHeight;
      const h = filters.offsetHeight;
      filters.style.top = (h + TOP + GAP > view ? view - h - GAP : TOP) + 'px';
    };

    fit();
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(fit);
      ro.observe(filters);
      ro.observe(shell);
    } else {
      window.addEventListener('resize', fit);
    }
    // Respaldo: también al desplazarse (por si el observador no alcanzó a avisar)
    let queued = false;
    shell.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fit(); });
    }, { passive: true });
  }

  /* ---------- App instalable y consulta sin conexión ----------
     Los navegadores solo permiten el service worker con HTTPS (o en localhost). */
  function initServiceWorker() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register('/sw.js').catch(() => { /* sin app instalable: el portal funciona igual */ });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPendingLinks();
    initLibrary();
    initSidebarFit();
    initToTop();
    initAccordions();
    initLoginModal();
    initServiceWorker();
  });
})();
