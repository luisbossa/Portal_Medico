/* Gestión de categorías */
const Categoria = require('../../models/categoria.model');
const { ICONOS, COLORES } = require('../../config/catalogos');
const { str, slugify, toInt, Validator } = require('../../utils/validation');

const ICONO_IDS = new Set(ICONOS.map((i) => i.id));
const COLOR_IDS = new Set(COLORES.map((c) => c.id));
const RESERVADOS = new Set(['todas', 'favoritos']); // los usa el filtro de la biblioteca

function readForm(body) {
  const v = new Validator();
  const nombre = str(body.nombre);
  v.required('nombre', nombre, 'Escribe el nombre de la categoría.').max('nombre', nombre, 80);

  const icono = str(body.icono);
  if (!ICONO_IDS.has(icono)) v.add('icono', 'Elige un icono.');

  const color = str(body.color);
  if (!COLOR_IDS.has(color)) v.add('color', 'Elige un color.');

  const orden = str(body.orden);
  if (orden && !(/^\d+$/.test(orden) && Number(orden) >= 1)) v.add('orden', 'Usa un número entero desde 1.');

  return { values: { nombre, icono, color, orden }, v };
}

function renderForm(res, { status = 200, mode, values, errors = {} }) {
  res.status(status).render('admin/categorias/form', {
    title: mode === 'create' ? 'Nueva categoría' : 'Editar categoría',
    section: 'categorias',
    mode,
    values,
    errors
  });
}

function index(req, res) {
  res.render('admin/categorias/index', {
    title: 'Categorías',
    section: 'categorias',
    categorias: Categoria.findAll()
  });
}

function newForm(req, res) {
  renderForm(res, { mode: 'create', values: { id: '', nombre: '', icono: 'i-file', color: 'celeste', orden: '' } });
}

function create(req, res) {
  const { values, v } = readForm(req.body);
  if (!v.ok) return renderForm(res, { status: 422, mode: 'create', values, errors: v.errors });

  // Identificador: siempre se genera desde el nombre; si está en uso o reservado se le agrega -2, -3…
  const base = slugify(values.nombre) || 'categoria';
  const taken = (id) => RESERVADOS.has(id) || Boolean(Categoria.findById(id));
  let id = base;
  for (let n = 2; taken(id); n += 1) id = `${base}-${n}`;

  // Orden: al final
  Categoria.create({ ...values, id, orden: Categoria.nextOrden() });
  req.flash('success', `Categoría ${values.nombre} creada.`);
  res.redirect('/admin/categorias');
}

function editForm(req, res, next) {
  const categoria = Categoria.findById(req.params.id);
  if (!categoria) return next();
  renderForm(res, { mode: 'edit', values: { ...categoria, orden: String(categoria.orden) } });
}

function update(req, res, next) {
  const actual = Categoria.findById(req.params.id);
  if (!actual) return next();

  const { values, v } = readForm(req.body);
  values.id = actual.id;
  if (!v.ok) return renderForm(res, { status: 422, mode: 'edit', values, errors: v.errors });

  Categoria.update(actual.id, { ...values, orden: values.orden ? toInt(values.orden) : actual.orden });
  req.flash('success', `Cambios guardados en ${values.nombre}.`);
  res.redirect('/admin/categorias');
}

function remove(req, res, next) {
  const categoria = Categoria.findAll().find((c) => c.id === req.params.id);
  if (!categoria) return next();

  if (categoria.total > 0) {
    req.flash('error', `${categoria.nombre} tiene ${categoria.total} protocolo${categoria.total === 1 ? '' : 's'}. Muévelos a otra categoría o elimínalos antes de borrarla.`);
  } else {
    Categoria.remove(categoria.id);
    req.flash('success', `Categoría ${categoria.nombre} eliminada.`);
  }
  res.redirect('/admin/categorias');
}

module.exports = { index, newForm, create, editForm, update, remove };
