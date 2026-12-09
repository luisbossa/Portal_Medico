/* Gestión de enlaces institucionales */
const Enlace = require('../../models/enlace.model');
const { ICONOS } = require('../../config/catalogos');
const { str, isSafeUrl, toInt, Validator } = require('../../utils/validation');

const ICONO_IDS = new Set(ICONOS.map((i) => i.id));

function readForm(body) {
  const v = new Validator();
  const titulo = str(body.titulo);
  v.required('titulo', titulo, 'Escribe el nombre del enlace.').max('titulo', titulo, 80);

  const descripcion = str(body.descripcion);
  v.max('descripcion', descripcion, 300);

  const url = str(body.url) || '#';
  if (!isSafeUrl(url)) v.add('url', 'La dirección debe empezar con https:// (o ser # si aún no se tiene).');
  v.max('url', url, 500);

  const icono = str(body.icono);
  if (!ICONO_IDS.has(icono)) v.add('icono', 'Elige un icono.');

  const boton = str(body.boton) || 'Abrir sitio';
  v.max('boton', boton, 40);

  const orden = str(body.orden);
  if (orden && !(/^\d+$/.test(orden) && Number(orden) >= 1)) v.add('orden', 'Usa un número entero desde 1.');

  return { values: { titulo, descripcion, url, icono, boton, orden }, v };
}

function renderForm(res, { status = 200, mode, values, errors = {} }) {
  res.status(status).render('admin/enlaces/form', {
    title: mode === 'create' ? 'Nuevo enlace' : 'Editar enlace',
    section: 'enlaces',
    mode,
    values,
    errors
  });
}

function index(req, res) {
  res.render('admin/enlaces/index', {
    title: 'Enlaces',
    section: 'enlaces',
    enlaces: Enlace.findAll()
  });
}

function newForm(req, res) {
  renderForm(res, { mode: 'create', values: { titulo: '', descripcion: '', url: 'https://', icono: 'i-link', boton: 'Abrir sitio', orden: '' } });
}

function create(req, res) {
  const { values, v } = readForm(req.body);
  if (!v.ok) return renderForm(res, { status: 422, mode: 'create', values, errors: v.errors });

  Enlace.create({ ...values, orden: values.orden ? toInt(values.orden) : Enlace.nextOrden() });
  req.flash('success', `Enlace ${values.titulo} creado.`);
  res.redirect('/admin/enlaces');
}

function editForm(req, res, next) {
  const enlace = Enlace.findById(toInt(req.params.id, -1));
  if (!enlace) return next();
  renderForm(res, { mode: 'edit', values: { ...enlace, orden: String(enlace.orden) } });
}

function update(req, res, next) {
  const actual = Enlace.findById(toInt(req.params.id, -1));
  if (!actual) return next();

  const { values, v } = readForm(req.body);
  values.id = actual.id;
  if (!v.ok) return renderForm(res, { status: 422, mode: 'edit', values, errors: v.errors });

  Enlace.update(actual.id, { ...values, orden: values.orden ? toInt(values.orden) : actual.orden });
  req.flash('success', `Cambios guardados en ${values.titulo}.`);
  res.redirect('/admin/enlaces');
}

function remove(req, res, next) {
  const enlace = Enlace.findById(toInt(req.params.id, -1));
  if (!enlace) return next();
  Enlace.remove(enlace.id);
  req.flash('success', `Enlace ${enlace.titulo} eliminado.`);
  res.redirect('/admin/enlaces');
}

module.exports = { index, newForm, create, editForm, update, remove };
