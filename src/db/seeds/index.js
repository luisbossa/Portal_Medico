/* Carga los datos iniciales en una base vacía */
const categorias = require('./categorias');
const protocolos = require('./protocolos');
const enlaces = require('./enlaces');
const { ICONOS_PROTOCOLO } = require('../../config/catalogos');

function seed(db) {
  const insertCategoria = db.prepare(
    'INSERT INTO categorias (id, nombre, icono, color, orden) VALUES (?, ?, ?, ?, ?)'
  );
  const insertProtocolo = db.prepare(
    'INSERT INTO protocolos (id, titulo, categoria_id, claves, icono, orden) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertRecurso = db.prepare(
    'INSERT INTO recursos (protocolo_id, tipo, texto, url, orden) VALUES (?, ?, ?, ?, ?)'
  );
  const insertEnlace = db.prepare(
    'INSERT INTO enlaces (titulo, descripcion, url, icono, boton, orden) VALUES (?, ?, ?, ?, ?, ?)'
  );

  categorias.forEach((c, i) => insertCategoria.run(c.id, c.nombre, c.icono, c.color || 'celeste', i + 1)); // el orden empieza en 1

  protocolos.forEach((p, i) => {
    insertProtocolo.run(p.id, p.titulo, p.categoria, p.claves || '', ICONOS_PROTOCOLO[p.id] || '', i + 1);
    (p.recursos || []).forEach((r, j) => insertRecurso.run(p.id, r.tipo, r.texto, r.url || '#', j + 1));
  });

  enlaces.forEach((e, i) => insertEnlace.run(e.titulo, e.descripcion, e.url, e.icono, e.boton, i + 1));

  return { categorias: categorias.length, protocolos: protocolos.length, enlaces: enlaces.length };
}

module.exports = { seed };
