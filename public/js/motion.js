/* ==========================================================================
   Transiciones de los avisos (panel y portal).
   motion.enter(el): el aviso baja y aparece mientras se abre su espacio.
   motion.leave(el): desaparece y luego cierra su espacio, sin que el contenido
   de abajo salte. Con "reducir movimiento" activo en el sistema, sin animación.
   ========================================================================== */
(function () {
  'use strict';

  const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)';
  const EASE_IN_OUT = 'cubic-bezier(.4, 0, .2, 1)';
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canAnimate = (el) => el && typeof el.animate === 'function' && !reduced();

  // Medidas que ocupan espacio vertical: se llevan a 0 para abrir o cerrar el hueco
  function box(el) {
    const cs = getComputedStyle(el);
    return {
      height: `${el.offsetHeight}px`,
      marginTop: cs.marginTop,
      marginBottom: cs.marginBottom,
      paddingTop: cs.paddingTop,
      paddingBottom: cs.paddingBottom,
      borderTopWidth: cs.borderTopWidth,
      borderBottomWidth: cs.borderBottomWidth
    };
  }
  const CLOSED = {
    height: '0px', marginTop: '0px', marginBottom: '0px',
    paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px'
  };
  const HIDDEN = { opacity: 0, transform: 'translateY(-10px) scale(.98)' };
  const SHOWN = { opacity: 1, transform: 'none' };

  // Aparecer: primero se abre el espacio, luego el aviso baja y se vuelve visible
  function enter(el) {
    if (!canAnimate(el)) return;
    el.style.animation = 'none'; // la animación de CSS es solo para los avisos que llegan con la página
    const open = box(el);
    el.style.overflow = 'hidden';
    const anim = el.animate([
      { ...CLOSED, ...HIDDEN },
      { ...open, ...HIDDEN, offset: 0.4 },
      { ...open, ...SHOWN }
    ], { duration: 520, easing: EASE_OUT });
    anim.onfinish = anim.oncancel = () => { el.style.overflow = ''; };
  }

  // Desaparecer: primero se desvanece, luego se cierra el espacio. done() al terminar.
  function leave(el, done) {
    const finish = () => { if (done) done(el); };
    if (!el || el.dataset.leaving) return;
    el.dataset.leaving = '1';
    if (!canAnimate(el)) { finish(); return; }
    const open = box(el);
    el.style.overflow = 'hidden';
    el.style.pointerEvents = 'none';
    const anim = el.animate([
      { ...open, ...SHOWN },
      { ...open, ...HIDDEN, offset: 0.45 },
      { ...CLOSED, ...HIDDEN }
    ], { duration: 460, easing: EASE_IN_OUT, fill: 'forwards' });
    anim.onfinish = finish;
  }

  // Quitar un aviso del documento con la transición de salida
  const remove = (el) => leave(el, () => el.remove());

  // Avisos que se reutilizan (atributo hidden): ocultar y volver a mostrar
  function reset(el) {
    el.getAnimations().forEach((a) => a.cancel());
    delete el.dataset.leaving;
    el.style.overflow = '';
    el.style.pointerEvents = '';
  }
  function hide(el) {
    if (!el || el.hidden) return;
    leave(el, () => { el.hidden = true; reset(el); });
  }
  function show(el) {
    if (!el) return;
    const wasVisible = !el.hidden && !el.dataset.leaving;
    reset(el);
    el.hidden = false;
    if (!wasVisible) enter(el);
  }

  window.motion = { enter, leave, remove, hide, show };
})();
