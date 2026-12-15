const { prepare, transaction } = require('../db/connection');

const BASE_SELECT = `
  SELECT p.id, p.titulo, p.categoria_id AS categoria, p.claves, p.icono, p.orden, p.creado, p.actualizado
  FROM protocolos p
  JOIN categorias c ON c.id = p.categoria_id
`;
const ORDER = 'ORDER BY c.orden, p.orden, p.titulo';

// Agrega a cada protocolo su lista de recursos (una sola consulta para todos)
function withRecursos(protocolos) {
  if (!protocolos.length) return [];
  const ids = protocolos.map((p) => p.id);
  const rows = prepare(`
    SELECT protocolo_id, tipo, texto, url
    FROM recursos
    WHERE protocolo_id IN (SELECT value FROM json_each(?))
    ORDER BY protocolo_id, orden, id
  `).all(JSON.stringify(ids));

  const byProtocolo = new Map(ids.map((id) => [id, []]));
  rows.forEach(({ protocolo_id: id, tipo, texto, url }) => byProtocolo.get(id).push({ tipo, texto, url }));

  return protocolos.map((p) => ({ ...p, recursos: byProtocolo.get(p.id) }));
}

function insertRecursos(conn, protocoloId, recursos) {
  const insert = conn.prepare('INSERT INTO recursos (protocolo_id, tipo, texto, url, orden) VALUES (?, ?, ?, ?, ?)');
  recursos.forEach((r, i) => insert.run(protocoloId, r.tipo, r.texto, r.url, i + 1)); // el orden empieza en 1
}

const Protocolo = {
  // Todos los protocolos (opcionalmente de una categoría), con sus recursos
  findAll({ categoria } = {}) {
    const rows = categoria
      ? prepare(`${BASE_SELECT} WHERE p.categoria_id = ? ${ORDER}`).all(categoria)
      : prepare(`${BASE_SELECT} ${ORDER}`).all();
    return withRecursos(rows);
  },

  findById(id) {
    const row = prepare(`${BASE_SELECT} WHERE p.id = ?`).get(id);
    return row ? withRecursos([row])[0] : null;
  },

  exists(id) {
    return Boolean(prepare('SELECT 1 FROM protocolos WHERE id = ?').get(id));
  },

  nextOrden(categoria) {
    return prepare('SELECT COALESCE(MAX(orden), 0) + 1 AS n FROM protocolos WHERE categoria_id = ?').get(categoria).n;
  },

  // Totales para los indicadores
  stats() {
    return prepare(`
      SELECT (SELECT COUNT(*) FROM protocolos) AS protocolos,
             (SELECT COUNT(*) FROM recursos)   AS documentos,
             (SELECT COUNT(*) FROM recursos WHERE url = '#') AS pendientes
    `).get();
  },

  create({ id, titulo, categoria, claves, icono = '', orden, recursos }) {
    transaction((conn) => {
      conn.prepare(`INSERT INTO protocolos (id, titulo, categoria_id, claves, icono, orden, creado, actualizado)
                    VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`)
        .run(id, titulo, categoria, claves, icono, orden);
      insertRecursos(conn, id, recursos);
    });
  },

  // Reemplaza los datos y la lista completa de recursos
  update(id, { titulo, categoria, claves, icono = '', orden, recursos }) {
    transaction((conn) => {
      conn.prepare("UPDATE protocolos SET titulo = ?, categoria_id = ?, claves = ?, icono = ?, orden = ?, actualizado = datetime('now') WHERE id = ?")
        .run(titulo, categoria, claves, icono, orden, id);
      conn.prepare('DELETE FROM recursos WHERE protocolo_id = ?').run(id);
      insertRecursos(conn, id, recursos);
    });
  },

  remove(id) {
    return prepare('DELETE FROM protocolos WHERE id = ?').run(id).changes > 0; // los recursos se borran en cascada
  }
};

module.exports = Protocolo;
