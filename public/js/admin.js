/* ==========================================================================
   Panel de administración: ayudas de los formularios.
   Todo funciona también sin JavaScript; esto solo lo hace más cómodo.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  // Confirmación antes de eliminar: ventana propia (si no existe, la del navegador)
  function initConfirm() {
    const modal = $('#confirmModal');
    const canUseModal = modal && typeof modal.showModal === 'function';
    let pending = null;

    const close = () => {
      if (!modal.open || modal.classList.contains('is-closing')) return;
      modal.classList.add('is-closing');
      setTimeout(() => {
        modal.classList.remove('is-closing');
        modal.close();
      }, 180);
    };

    if (canUseModal) {
      $('[data-confirm-cancel]', modal).addEventListener('click', close);
      $('[data-confirm-accept]', modal).addEventListener('click', () => {
        const form = pending;
        pending = null;
        close();
        if (form) setTimeout(() => form.submit(), 120); // submit() no vuelve a disparar el evento
      });
      // Esc y clic fuera de la tarjeta cierran con la misma animación
      modal.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
      modal.addEventListener('click', (event) => { if (event.target === modal) close(); });
      modal.addEventListener('close', () => { pending = null; });
    }

    document.addEventListener('submit', (event) => {
      const form = event.target.closest('form[data-confirm]');
      if (!form) return;
      event.preventDefault();
      if (!canUseModal) {
        if (window.confirm(form.dataset.confirm)) form.submit();
        return;
      }
      // «¿Eliminar «X»? Esta acción…» → título hasta el signo «?», el resto como texto
      const message = form.dataset.confirm;
      const cut = message.indexOf('?');
      $('#confirmTitle').textContent = cut >= 0 ? message.slice(0, cut + 1) : message;
      $('#confirmText').textContent = (cut >= 0 && message.slice(cut + 1).trim()) || 'Esta acción no se puede deshacer.';
      pending = form;
      modal.showModal();
      $('[data-confirm-cancel]', modal).focus(); // el foco en la opción segura
    });
  }

  // Avisos: se pueden cerrar y los de éxito se ocultan solos
  // Quitar un aviso con su transición (motion.js); sin ese archivo, de inmediato
  const removeNotice = (el) => (window.motion ? window.motion.remove(el) : el.remove());

  function initFlash() {
    const hide = removeNotice;
    $$('[data-flash]').forEach((el) => {
      const close = $('[data-flash-close]', el);
      if (close) close.addEventListener('click', () => hide(el));
      if (el.classList.contains('flash--success')) setTimeout(() => hide(el), 5000);
    });
  }

  // Mostrar u ocultar la contraseña
  function initPasswordToggle() {
    $$('[data-toggle-password]').forEach((btn) => {
      const input = document.getElementById(btn.dataset.togglePassword);
      if (!input) return;
      btn.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(show));
        btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
        input.focus();
      });
    });
  }

  // Filtros en vivo: al escribir o elegir se piden los resultados y se cambia solo la tabla
  // (el cuadro de búsqueda no se recarga, así no pierde el foco ni lo escrito)
  function initLiveFilter() {
    $$('form[data-live-filter]').forEach((form) => {
      let timer = null;
      let controller = null;

      const run = async () => {
        clearTimeout(timer);
        const params = new URLSearchParams();
        for (const [key, value] of new FormData(form)) {
          if (String(value).trim()) params.append(key, value);
        }
        const query = params.toString();
        const url = form.action + (query ? '?' + query : '');

        if (controller) controller.abort();
        controller = new AbortController();
        try {
          const res = await fetch(url, { headers: { Accept: 'text/html' }, signal: controller.signal });
          if (!res.ok) throw new Error(String(res.status));
          const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
          $$('[data-live-part]').forEach((part) => {
            const fresh = doc.querySelector('[data-live-part="' + part.dataset.livePart + '"]');
            if (fresh) part.innerHTML = fresh.innerHTML;
          });
          // El botón «Nuevo …» conserva la categoría filtrada
          const action = $('.a-head .btn--primary');
          const freshAction = doc.querySelector('.a-head .btn--primary');
          if (action && freshAction) action.href = freshAction.getAttribute('href');
          history.replaceState(null, '', url);
        } catch (err) {
          if (err.name !== 'AbortError') form.submit(); // si falla, filtra de la forma normal
        }
      };

      form.addEventListener('input', (event) => {
        if (event.target.matches('select')) return;
        clearTimeout(timer);
        timer = setTimeout(run, 250);
      });
      form.addEventListener('change', (event) => {
        if (event.target.matches('select')) run();
      });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        run();
      });
    });
  }

  // Editor de documentos de un protocolo: agregar, quitar y ordenar filas
  function initResourceEditor() {
    const list = $('[data-res-list]');
    const template = $('[data-res-template]');
    const addBtn = $('[data-res-add]');
    if (!list || !template || !addBtn) return;

    const refresh = () => {
      const rows = $$('[data-res-row]', list);
      rows.forEach((row, i) => {
        $('[data-res-up]', row).disabled = i === 0;
        $('[data-res-down]', row).disabled = i === rows.length - 1;
      });
    };

    addBtn.addEventListener('click', () => {
      const row = template.content.firstElementChild.cloneNode(true);
      row.classList.add('is-new');
      list.appendChild(row);
      refresh();
      $('input[name="recurso_texto[]"]', row).focus();
    });

    list.addEventListener('click', (event) => {
      const row = event.target.closest('[data-res-row]');
      if (!row) return;
      if (event.target.closest('[data-res-remove]')) {
        row.remove();
        if (!$('[data-res-row]', list)) addBtn.click(); // siempre queda al menos una fila
      } else if (event.target.closest('[data-res-up]') && row.previousElementSibling) {
        list.insertBefore(row, row.previousElementSibling);
      } else if (event.target.closest('[data-res-down]') && row.nextElementSibling) {
        list.insertBefore(row.nextElementSibling, row);
      } else {
        return;
      }
      refresh();
    });

    refresh();
  }

  // Menú de la cuenta: se cierra al hacer clic fuera o con Escape
  function initUserMenu() {
    const menu = $('[data-user-menu]');
    if (!menu) return;
    document.addEventListener('click', (event) => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        $('summary', menu).focus();
      }
    });
  }

  // Cambio de contraseña: medidor de seguridad, requisitos y coincidencia en vivo
  function initPasswordStrength() {
    const form = $('[data-password-form]');
    if (!form) return;
    const input = $('[data-password-new]', form);
    const confirm = $('[data-password-confirm]', form);
    const meter = $('[data-password-meter]', form);
    const label = $('[data-password-label]', form);
    const match = $('[data-password-match]', form);
    const min = Number(input.getAttribute('minlength')) || 8;
    const LABELS = ['Seguridad de la contraseña', 'Débil', 'Regular', 'Buena', 'Muy segura'];

    const rules = {
      length: (v) => v.length >= min,
      case: (v) => /[a-záéíóúñ]/.test(v) && /[A-ZÁÉÍÓÚÑ]/.test(v),
      number: (v) => /\d/.test(v),
      symbol: (v) => /[^A-Za-z0-9áéíóúñÁÉÍÓÚÑ\s]/.test(v)
    };

    const update = () => {
      const value = input.value;
      let passed = 0;
      Object.entries(rules).forEach(([key, test]) => {
        const ok = test(value);
        if (ok) passed += 1;
        const item = $(`[data-rule="${key}"]`, form);
        if (item) item.classList.toggle('is-ok', ok);
      });
      // Sin el largo mínimo no pasa de débil
      const level = !value ? 0 : (rules.length(value) ? passed : 1);
      meter.dataset.level = String(level);
      label.textContent = LABELS[level];

      if (match) {
        if (!confirm.value) { if (window.motion) window.motion.hide(match); else match.hidden = true; return; }
        const same = confirm.value === value;
        if (window.motion) window.motion.show(match); else match.hidden = false;
        match.textContent = same ? 'Las contraseñas coinciden.' : 'Las contraseñas no coinciden.';
        match.classList.toggle('is-ok', same);
        match.classList.toggle('is-bad', !same);
      }
    };

    input.addEventListener('input', update);
    confirm.addEventListener('input', update);
    update();
  }

  // Configuración: al elegir un tema se ve cómo queda; al guardar se aplica de inmediato
  // en el panel y en las pestañas abiertas del portal, sin recargar la página.
  // Sin JavaScript (o si falla la petición) el formulario se envía de la forma normal.
  function initThemeForm() {
    const form = $('[data-theme-form]');
    if (!form) return;
    const saved = () => document.documentElement.dataset.savedTheme;
    document.documentElement.dataset.savedTheme = document.documentElement.dataset.theme;

    // La tarjeta toma los colores del tono elegido y la miniatura pasa a elegir ese tono
    const showTone = (input) => {
      const option = input.closest('[data-theme-option]');
      option.style.setProperty('--t-page', input.dataset.page);
      option.style.setProperty('--t-primary', input.dataset.primary);
      option.style.setProperty('--t-accent', input.dataset.accent);
      $('[data-theme-tone]', option).textContent = input.dataset.tone;
      $('[data-theme-preview]', option).htmlFor = input.id;
    };

    form.addEventListener('change', (event) => {
      if (event.target.name !== 'tema') return;
      showTone(event.target);
      document.documentElement.dataset.theme = event.target.value; // vista previa en el panel
    });

    // Al salir sin guardar, la vista previa no debe quedar en la caché del navegador
    window.addEventListener('pagehide', () => {
      if (saved()) document.documentElement.dataset.theme = saved();
    });

    form.addEventListener('submit', async (event) => {
      if (!window.fetch || !window.portalTheme) return;
      event.preventDefault();
      const button = $('[data-theme-save]', form);
      button.disabled = true;
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new URLSearchParams(new FormData(form))
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          if (data.csrf) form.elements._csrf.value = data.csrf; // token vencido: el siguiente intento ya sirve
          showFlash('error', data.error || 'No se pudo guardar el tema.');
          return;
        }
        window.portalTheme.save(data);
        document.documentElement.dataset.savedTheme = data.tema;
        $$('[data-theme-option]', form).forEach((option) => {
          $('.theme-option__badge', option).hidden = !$(`input[value="${data.tema}"]`, option);
        });
        showFlash('success', data.mensaje);
      } catch {
        form.submit(); // sin conexión con el servidor por fetch: envío normal
      } finally {
        button.disabled = false;
      }
    });
  }

  // Aviso igual al que genera el servidor (partials/admin/flash.ejs)
  function showFlash(type, message) {
    $$('[data-flash]').forEach(removeNotice); // el aviso anterior se va mientras llega el nuevo
    const el = document.createElement('div');
    el.className = `flash flash--${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.dataset.flash = '';
    const use = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
    el.innerHTML = `${use(type === 'error' ? 'i-alert' : 'i-check')}<p></p><button type="button" class="flash__close" aria-label="Cerrar aviso" data-flash-close>${use('i-x')}</button>`;
    $('p', el).textContent = message;
    $('#contenido').prepend(el);
    if (window.motion) window.motion.enter(el);
    const hide = () => removeNotice(el);
    $('[data-flash-close]', el).addEventListener('click', hide);
    if (type === 'success') setTimeout(hide, 5000);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initConfirm();
    initThemeForm();
    initUserMenu();
    initPasswordStrength();
    initFlash();
    initPasswordToggle();
    initLiveFilter();
    initResourceEditor();
  });
})();
