/* Cambio de contraseña del administrador */
const Usuario = require('../../models/usuario.model');
const { hashPassword, verifyPassword } = require('../../utils/password');
const { Validator } = require('../../utils/validation');

const MIN_LENGTH = 8;
const raw = (value) => (typeof value === 'string' ? value : '');

// Hora de inicio de la sesión, en formato local (si la sesión es anterior a este dato, no se muestra)
function sessionStart(req) {
  const at = req.session.user && req.session.user.loginAt;
  if (!at) return '';
  return new Intl.DateTimeFormat('es-CR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Costa_Rica' }).format(new Date(at));
}

function render(req, res, { status = 200, errors = {} } = {}) {
  res.status(status).render('admin/cuenta', {
    title: 'Mi cuenta',
    section: 'cuenta',
    errors,
    minLength: MIN_LENGTH,
    usuario: req.session.user.usuario,
    inicioSesion: sessionStart(req)
  });
}

function show(req, res) {
  render(req, res);
}

async function update(req, res) {
  const actual = raw(req.body.actual);
  const nueva = raw(req.body.nueva);
  const confirmar = raw(req.body.confirmar);
  const v = new Validator();

  const user = Usuario.findById(req.session.user.id);
  if (!user || !(await verifyPassword(actual, user.clave))) v.add('actual', 'La contraseña actual no es correcta.');
  if (nueva.length < MIN_LENGTH) v.add('nueva', `Usa al menos ${MIN_LENGTH} caracteres.`);
  else if (nueva.length > 200) v.add('nueva', 'Máximo 200 caracteres.');
  else if (nueva === actual) v.add('nueva', 'La nueva contraseña debe ser distinta de la actual.');
  if (confirmar !== nueva) v.add('confirmar', 'Las contraseñas no coinciden.');

  if (!v.ok) return render(req, res, { status: 422, errors: v.errors });

  Usuario.updateClave(user.id, await hashPassword(nueva));
  req.flash('success', 'Contraseña actualizada.');
  res.redirect('/admin/cuenta');
}

module.exports = { show, update };
