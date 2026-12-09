const { prepare } = require('../db/connection');

const Categoria = {
  // Todas las categorías con su número de protocolos
  findAll() {
    return prepare(`
      SELECT c.id, c.nombre, c.icono, c.color, c.orden, COUNT(p.id) AS total
      FROM categorias c
      LEFT JOIN protocolos p ON p.categoria_id = c.id
      GROUP BY c.id
      ORDER BY c.orden, c.nombre
    `).all();
  },

  findById(id) {
    return prepare('SELECT id, nombre, icono, color, orden FROM categorias WHERE id = ?').get(id) || null;
  },

  count() {
    return prepare('SELECT COUNT(*) AS n FROM categorias').get().n;
  },

  nextOrden() {
    return prepare('SELECT COALESCE(MAX(orden), 0) + 1 AS n FROM categorias').get().n;
  },

  create({ id, nombre, icono, color, orden }) {
    prepare('INSERT INTO categorias (id, nombre, icono, color, orden) VALUES (?, ?, ?, ?, ?)')
      .run(id, nombre, icono, color, orden);
  },

  update(id, { nombre, icono, color, orden }) {
    prepare('UPDATE categorias SET nombre = ?, icono = ?, color = ?, orden = ? WHERE id = ?')
      .run(nombre, icono, color, orden, id);
  },

  // Solo se borra si no tiene protocolos (la base lo impide igualmente)
  remove(id) {
    return prepare('DELETE FROM categorias WHERE id = ?').run(id).changes > 0;
  }
};

module.exports = Categoria;
