/* Configuración general del portal: por ahora, el tema de color */
const Ajuste = require('../../models/ajuste.model');
const { TEMAS, buscarTono } = require('../../config/catalogos');
const { wantsJson } = require('../../middlewares/auth');

function render(req, res, { status = 200, error = '' } = {}) {
  res.status(status).render('admin/configuracion', {
    title: 'Configuración',
    section: 'configuracion',
    temas: TEMAS,
    error
  });
}

function show(req, res) {
  render(req, res);
}

function update(req, res) {
  const tema = typeof req.body.tema === 'string' ? req.body.tema : '';
  const error = 'Elige uno de los temas y su tonalidad.';
  if (!Ajuste.esTema(tema)) {
    if (wantsJson(req)) return res.status(422).json({ ok: false, error });
    return render(req, res, { status: 422, error });
  }

  Ajuste.setTema(tema);
  const { nombre, muestra } = buscarTono(tema);
  const mensaje = `Tema «${nombre}» aplicado en todo el portal.`;

  // Guardado desde la página (fetch): se aplica sin recargar.
  // at: hora del cambio, para que las pestañas abiertas sepan si su tema quedó viejo.
  if (wantsJson(req)) return res.json({ ok: true, tema, color: muestra[0], mensaje, at: Date.now() });

  req.flash('success', mensaje);
  res.redirect('/admin/configuracion');
}

module.exports = { show, update };
