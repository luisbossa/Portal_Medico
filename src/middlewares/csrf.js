/* Protección CSRF: cada formulario del panel envía un token guardado en la sesión */
const crypto = require('node:crypto');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function sameToken(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

function csrf(req, res, next) {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  res.locals.csrfToken = req.session.csrf;

  if (SAFE_METHODS.has(req.method)) return next();
  if (sameToken(req.body && req.body._csrf, req.session.csrf)) return next();

  // Token ausente o vencido (por ejemplo, la página estuvo abierta muchas horas).
  // A la ventana emergente se le devuelve un token nuevo para que reintente sola.
  if ((req.get('Accept') || '').includes('application/json')) {
    return res.status(403).json({ ok: false, error: 'La sesión del formulario expiró. Vuelve a intentarlo.', csrf: req.session.csrf });
  }
  req.session.flash = { type: 'error', message: 'La sesión del formulario expiró. Vuelve a intentarlo.' };
  const back = req.get('Referer');
  res.redirect(back && new URL(back, 'http://x').pathname.startsWith('/admin') ? back : '/admin');
}

module.exports = csrf;
