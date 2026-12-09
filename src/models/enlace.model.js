const { prepare } = require('../db/connection');

const Enlace = {
  findAll() {
    return prepare(`
      SELECT id, titulo, descripcion, url, icono, boton, orden
      FROM enlaces
      ORDER BY orden, titulo
    `).all();
  },

  findById(id) {
    return prepare('SELECT id, titulo, descripcion, url, icono, boton, orden FROM enlaces WHERE id = ?').get(id) || null;
  },

  count() {
    return prepare('SELECT COUNT(*) AS n FROM enlaces').get().n;
  },

  nextOrden() {
    return prepare('SELECT COALESCE(MAX(orden), 0) + 1 AS n FROM enlaces').get().n;
  },

  create({ titulo, descripcion, url, icono, boton, orden }) {
    prepare('INSERT INTO enlaces (titulo, descripcion, url, icono, boton, orden) VALUES (?, ?, ?, ?, ?, ?)')
      .run(titulo, descripcion, url, icono, boton, orden);
  },

  update(id, { titulo, descripcion, url, icono, boton, orden }) {
    prepare('UPDATE enlaces SET titulo = ?, descripcion = ?, url = ?, icono = ?, boton = ?, orden = ? WHERE id = ?')
      .run(titulo, descripcion, url, icono, boton, orden, id);
  },

  remove(id) {
    return prepare('DELETE FROM enlaces WHERE id = ?').run(id).changes > 0;
  }
};

module.exports = Enlace;
