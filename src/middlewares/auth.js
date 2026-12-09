/* Acceso al panel: solo con sesión iniciada */

// Solo se vuelve a rutas internas del panel después de entrar
const safeNext = (value) =>
  typeof value === 'string' && value.startsWith('/admin') && !value.startsWith('//') ? value : '/admin';

// La petición viene de la ventana emergente de acceso (fetch) y espera JSON
const wantsJson = (req) => (req.get('Accept') || '').includes('application/json');

function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    res.locals.user = req.session.user;
    return next();
  }
  const next_ = req.method === 'GET' ? `?next=${encodeURIComponent(req.originalUrl)}` : '';
  res.redirect(`/admin/login${next_}`);
}

function redirectIfAuth(req, res, next) {
  if (req.session && req.session.user) {
    return wantsJson(req) ? res.json({ ok: true, redirect: '/admin' }) : res.redirect('/admin');
  }
  next();
}

module.exports = { requireAuth, redirectIfAuth, safeNext, wantsJson };
