/* Inicio y cierre de sesión del panel.
   El acceso se usa de dos formas:
     - página /admin/login (formulario normal, funciona sin JavaScript)
     - ventana emergente del portal (botón "Ingresar"), que envía el mismo
       formulario con fetch y recibe la respuesta en JSON. */
const Usuario = require('../../models/usuario.model');
const { verifyPassword, hashPasswordSync } = require('../../utils/password');
const { str } = require('../../utils/validation');
const { safeNext, wantsJson } = require('../../middlewares/auth');
const limiter = require('../../middlewares/login-limiter');

// Si el usuario no existe se compara igual contra una clave falsa:
// así la respuesta tarda lo mismo y no revela qué usuarios existen.
const DUMMY_HASH = hashPasswordSync('clave-de-relleno');

const MSG_BLOQUEO = 'Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.';
const MSG_INCORRECTO = 'Usuario o contraseña incorrectos.';

function renderLogin(res, { status = 200, usuario = '', error = null, next = '/admin', notice = null } = {}) {
  res.status(status).render('admin/login', {
    layout: 'layouts/auth',
    title: 'Iniciar sesión',
    usuario,
    error,
    notice,
    next
  });
}

// Responde según quién pidió: la ventana emergente (JSON) o la página de acceso
function fail(req, res, { status, error, usuario, next }) {
  if (wantsJson(req)) return res.status(status).json({ ok: false, error });
  renderLogin(res, { status, usuario, next, error });
}

function showLogin(req, res) {
  renderLogin(res, {
    next: safeNext(req.query.next),
    notice: req.query.salida !== undefined ? 'Cerraste la sesión.' : null
  });
}

// GET /admin/sesion — la ventana emergente pide aquí el token del formulario
// (y si ya hay sesión iniciada, va directo al panel)
function sessionStatus(req, res) {
  res.json({ autenticado: Boolean(req.session.user), csrf: req.session.csrf });
}

async function login(req, res) {
  const usuario = str(req.body.usuario);
  const clave = typeof req.body.clave === 'string' ? req.body.clave : '';
  const next = safeNext(req.body.next);

  if (limiter.isBlocked(req)) {
    return fail(req, res, { status: 429, error: MSG_BLOQUEO, usuario, next });
  }

  if (!usuario || !clave) {
    return fail(req, res, { status: 422, error: 'Escribe el usuario y la contraseña.', usuario, next });
  }

  const user = Usuario.findByUsuario(usuario);
  const valid = await verifyPassword(clave, user ? user.clave : DUMMY_HASH);

  if (!user || !valid) {
    limiter.registerFailure(req);
    const status = limiter.isBlocked(req) ? 429 : 401;
    return fail(req, res, { status, error: status === 429 ? MSG_BLOQUEO : MSG_INCORRECTO, usuario, next });
  }

  limiter.registerSuccess(req);

  // Nueva sesión al entrar (evita reutilizar un identificador anterior)
  await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
  req.session.user = { id: user.id, usuario: user.usuario, loginAt: Date.now() };
  await new Promise((resolve, reject) => req.session.save((err) => (err ? reject(err) : resolve())));

  if (wantsJson(req)) return res.json({ ok: true, redirect: next });
  res.redirect(next);
}

function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('portal.sid', { path: '/admin' });
    res.redirect('/'); // al salir se vuelve directo al inicio del portal
  });
}

module.exports = { showLogin, sessionStatus, login, logout };
