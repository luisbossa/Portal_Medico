/* Gestión de protocolos y sus documentos */
const Categoria = require('../../models/categoria.model');
const Protocolo = require('../../models/protocolo.model');
const { TIPOS_RECURSO, ICONOS } = require('../../config/catalogos');
const { str, list, slugify, isSafeUrl, toInt, Validator } = require('../../utils/validation');

const TIPOS = new Set(TIPOS_RECURSO.map((t) => t.id));
const MAX_RECURSOS = 80; // la tarjeta de declaración obligatoria tiene ~60 documentos
const ICONO_IDS = new Set(ICONOS.map((i) => i.id));

const normalize = (text) => String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function emptyRecurso() {
  return { tipo: 'protocolo', texto: '', url: '#' };
}

// Lee y valida el formulario. Las filas de documentos vacías se ignoran.
function readForm(body) {
  const v = new Validator();

  const titulo = str(body.titulo);
  v.required('titulo', titulo, 'Escribe el nombre del protocolo.').max('titulo', titulo, 150);

  const categoria = str(body.categoria);
  if (!Categoria.findById(categoria)) v.add('categoria', 'Elige una categoría.');

  // Ilustración: '' = usar la de la categoría
  const icono = str(body.icono);
  if (icono && !ICONO_IDS.has(icono)) v.add('icono', 'Elige un icono de la lista.');

  const claves = str(body.claves);
  v.max('claves', claves, 500);

  const orden = str(body.orden);
  if (orden && !(/^\d+$/.test(orden) && Number(orden) >= 1)) v.add('orden', 'Usa un número entero desde 1.');

  const tipos = list(body.recurso_tipo);
  const textos = list(body.recurso_texto);
  const urls = list(body.recurso_url);
  const recursos = textos
    .map((texto, i) => ({ tipo: tipos[i] || 'enlace', texto, url: urls[i] || '#' }))
    .filter((r) => r.texto || r.url !== '#');

  if (recursos.length > MAX_RECURSOS) v.add('recursos', `Máximo ${MAX_RECURSOS} documentos por protocolo.`);
  recursos.forEach((r, i) => {
    const n = `Documento ${i + 1}`;
    if (!TIPOS.has(r.tipo)) v.add('recursos', `${n}: tipo no válido.`);
    if (!r.texto) v.add('recursos', `${n}: escribe su nombre.`);
    else if (r.texto.length > 200) v.add('recursos', `${n}: el nombre es muy largo (máximo 200 caracteres).`);
    if (!isSafeUrl(r.url)) v.add('recursos', `${n}: la dirección debe empezar con https://, con / (archivo del portal) o ser # (pendiente).`);
  });

  return { values: { titulo, categoria, claves, icono, orden, recursos }, errors: v.errors, ok: v.ok };
}

function renderForm(res, { status = 200, mode, values, errors = {} }) {
  res.status(status).render('admin/protocolos/form', {
    title: mode === 'create' ? 'Nuevo protocolo' : 'Editar protocolo',
    section: 'protocolos',
    mode,
    values: { ...values, recursos: values.recursos.length ? values.recursos : [emptyRecurso()] },
    errors,
    categorias: Categoria.findAll()
  });
}

function index(req, res) {
  const categorias = Categoria.findAll();
  const categoria = categorias.some((c) => c.id === req.query.categoria) ? req.query.categoria : '';
  const q = str(req.query.q);

  let protocolos = Protocolo.findAll({ categoria: categoria || undefined });
  if (q) {
    const words = normalize(q).split(/\s+/).filter(Boolean);
    protocolos = protocolos.filter((p) => {
      const text = normalize(`${p.titulo} ${p.claves} ${p.id}`);
      return words.every((w) => text.includes(w));
    });
  }

  res.render('admin/protocolos/index', {
    title: 'Protocolos',
    section: 'protocolos',
    protocolos,
    categorias,
    porCategoria: Object.fromEntries(categorias.map((c) => [c.id, c])),
    filtros: { q, categoria }
  });
}

function newForm(req, res) {
  const categorias = Categoria.findAll();
  const categoria = categorias.some((c) => c.id === req.query.categoria) ? req.query.categoria : (categorias[0] || {}).id || '';
  renderForm(res, {
    mode: 'create',
    values: { id: '', titulo: '', categoria, claves: '', icono: '', orden: '', recursos: [emptyRecurso()] }
  });
}

function create(req, res) {
  const { values, errors, ok } = readForm(req.body);

  if (!ok) return renderForm(res, { status: 422, mode: 'create', values, errors });

  // Identificador: siempre se genera desde el título; si ya existe se le agrega -2, -3…
  const base = slugify(values.titulo) || 'protocolo';
  let id = base;
  for (let n = 2; Protocolo.exists(id); n += 1) id = `${base}-${n}`;

  // Orden: al final de su categoría
  Protocolo.create({ ...values, id, orden: Protocolo.nextOrden(values.categoria) });
  req.flash('success', `Protocolo ${values.titulo} creado.`);
  res.redirect('/admin/protocolos');
}

function editForm(req, res, next) {
  const protocolo = Protocolo.findById(req.params.id);
  if (!protocolo) return next();
  renderForm(res, { mode: 'edit', values: { ...protocolo, orden: String(protocolo.orden) } });
}

function update(req, res, next) {
  const id = req.params.id;
  if (!Protocolo.exists(id)) return next();

  const { values, errors, ok } = readForm(req.body);
  values.id = id;
  if (!ok) return renderForm(res, { status: 422, mode: 'edit', values, errors });

  const actual = Protocolo.findById(id);
  Protocolo.update(id, {
    ...values,
    orden: values.orden ? toInt(values.orden) : (actual.categoria === values.categoria ? actual.orden : Protocolo.nextOrden(values.categoria))
  });
  req.flash('success', `Cambios guardados en ${values.titulo}.`);
  res.redirect('/admin/protocolos');
}

function remove(req, res, next) {
  const protocolo = Protocolo.findById(req.params.id);
  if (!protocolo) return next();
  Protocolo.remove(protocolo.id);
  req.flash('success', `Protocolo ${protocolo.titulo} eliminado.`);
  res.redirect('/admin/protocolos');
}

module.exports = { index, newForm, create, editForm, update, remove };
