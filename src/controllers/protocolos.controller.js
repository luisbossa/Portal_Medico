const Categoria = require('../models/categoria.model');
const Protocolo = require('../models/protocolo.model');
const config = require('../config');

// «nuevo» si se creó hace poco, «actualizado» si se editó hace poco; las fechas no se envían al navegador.
// SQLite guarda datetime('now') en UTC como "AAAA-MM-DD HH:MM:SS".
function novedad(creado, actualizado) {
  const limite = Date.now() - config.novedadDias * 24 * 60 * 60 * 1000;
  const reciente = (fecha) => Boolean(fecha) && Date.parse(fecha.replace(' ', 'T') + 'Z') >= limite;
  if (reciente(creado)) return 'nuevo';
  if (reciente(actualizado)) return 'actualizado';
  return null;
}

// Biblioteca de protocolos: es la página principal (/).
// La búsqueda y los filtros corren en el navegador (respuesta inmediata al escribir);
// el servidor entrega el catálogo completo. /?q=dengue&categoria=infecciosas abre la lista ya filtrada.
function index(req, res) {
  const categorias = Categoria.findAll();

  const portalData = {
    categorias: Object.fromEntries(categorias.map((c) => [c.id, { nombre: c.nombre, icono: c.icono, color: c.color }])),
    protocolos: Protocolo.findAll().map(({ orden, creado, actualizado, ...p }) => ({ ...p, novedad: novedad(creado, actualizado) }))
  };

  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';

  res.render('pages/protocolos', {
    title: 'Protocolos',
    currentPage: 'protocolos',
    q,
    portalData
  });
}

module.exports = { index };
