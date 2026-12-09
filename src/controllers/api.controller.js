/* API JSON de solo lectura */
const Categoria = require('../models/categoria.model');
const Protocolo = require('../models/protocolo.model');
const Enlace = require('../models/enlace.model');

function health(req, res) {
  res.json({ ok: true, protocolos: Protocolo.stats().protocolos });
}

function categorias(req, res) {
  res.json(Categoria.findAll());
}

// GET /api/protocolos?categoria=cronicas
function protocolos(req, res) {
  const categoria = typeof req.query.categoria === 'string' ? req.query.categoria : undefined;
  if (categoria && !Categoria.findById(categoria)) {
    return res.status(404).json({ error: 'Categoría no encontrada' });
  }
  res.json(Protocolo.findAll({ categoria }));
}

function protocolo(req, res) {
  const item = Protocolo.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Protocolo no encontrado' });
  res.json(item);
}

function enlaces(req, res) {
  res.json(Enlace.findAll());
}

module.exports = { health, categorias, protocolos, protocolo, enlaces };
