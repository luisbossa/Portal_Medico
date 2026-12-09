/* Crea las tablas, aplica cambios a bases anteriores, carga los datos iniciales
   si la base está vacía y crea el administrador si no hay ninguno. */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const { getDb, transaction } = require('./connection');
const { seed } = require('./seeds');
const { hashPasswordSync } = require('../utils/password');

const SCHEMA = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
const TABLES = ['recursos', 'protocolos', 'categorias', 'enlaces', 'usuarios', 'sesiones', 'ajustes']; // orden seguro para borrar

// Colores de las categorías iniciales, para bases creadas antes de existir la columna
const COLORES_INICIALES = { cronicas: 'rosa', materno: 'ambar', infecciosas: 'verde', oncologia: 'morado', mental: 'azul' };

const hasColumn = (db, table, column) =>
  db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column);

function migrate(db) {
  if (!hasColumn(db, 'categorias', 'color')) {
    transaction((conn) => {
      conn.exec("ALTER TABLE categorias ADD COLUMN color TEXT NOT NULL DEFAULT 'celeste'");
      const update = conn.prepare('UPDATE categorias SET color = ? WHERE id = ?');
      Object.entries(COLORES_INICIALES).forEach(([id, color]) => update.run(color, id));
    });
  }

  // Fechas de alta y edición de los protocolos (etiquetas «Nuevo» y «Actualizado»).
  // Los que ya existían quedan sin fecha: no se marcan como novedad.
  if (!hasColumn(db, 'protocolos', 'creado')) db.exec('ALTER TABLE protocolos ADD COLUMN creado TEXT');
  if (!hasColumn(db, 'protocolos', 'actualizado')) db.exec('ALTER TABLE protocolos ADD COLUMN actualizado TEXT');

  // Las estadísticas de uso se quitaron: se borra su tabla si quedó de una versión anterior
  db.exec('DROP TABLE IF EXISTS estadisticas');

  // Tipos de documento: solo guía principal, PDF, tabla y video.
  // Las bases antiguas aceptaban infografía, calculadora y enlace: esos documentos se eliminan
  // y la tabla se reconstruye con la nueva regla (SQLite no permite cambiar un CHECK).
  const { sql } = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'recursos'").get() || {};
  if (sql && sql.includes("'infografia'")) {
    transaction((conn) => {
      conn.exec(`
        DELETE FROM recursos WHERE tipo NOT IN ('protocolo', 'tabla', 'video');
        CREATE TABLE recursos_nueva (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          protocolo_id  TEXT NOT NULL REFERENCES protocolos(id) ON UPDATE CASCADE ON DELETE CASCADE,
          tipo          TEXT NOT NULL CHECK (tipo IN ('protocolo', 'pdf', 'tabla', 'video')),
          texto         TEXT NOT NULL,
          url           TEXT NOT NULL DEFAULT '#',
          orden         INTEGER NOT NULL DEFAULT 0
        );
        INSERT INTO recursos_nueva (id, protocolo_id, tipo, texto, url, orden)
          SELECT id, protocolo_id, tipo, texto, url, orden FROM recursos;
        DROP TABLE recursos;
        ALTER TABLE recursos_nueva RENAME TO recursos;
        CREATE INDEX IF NOT EXISTS idx_recursos_protocolo ON recursos (protocolo_id, orden);
      `);
    });
  }
}

// El orden empieza en 1 (antes en 0): se renumera una sola vez 1, 2, 3… respetando
// el orden en que ya se mostraba cada lista. Queda anotado en ajustes para no repetirlo.
function ordenDesdeUno(db) {
  if (db.prepare("SELECT 1 FROM ajustes WHERE clave = 'orden_desde_1'").get()) return;
  const renumerar = (tabla, grupo, desempate) => `
    UPDATE ${tabla} SET orden = n.pos
    FROM (SELECT id, ROW_NUMBER() OVER (${grupo ? `PARTITION BY ${grupo} ` : ''}ORDER BY orden, ${desempate}) AS pos FROM ${tabla}) AS n
    WHERE ${tabla}.id = n.id;`;
  transaction((conn) => {
    conn.exec(
      renumerar('categorias', '', 'nombre') +
      renumerar('enlaces', '', 'titulo') +
      renumerar('protocolos', 'categoria_id', 'titulo') +
      renumerar('recursos', 'protocolo_id', 'id') +
      "INSERT INTO ajustes (clave, valor) VALUES ('orden_desde_1', '1');"
    );
  });
}

function ensureAdmin(db) {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM usuarios').get();
  if (n > 0) return false;
  db.prepare('INSERT INTO usuarios (usuario, clave) VALUES (?, ?)')
    .run(config.admin.usuario, hashPasswordSync(config.admin.clave));
  return true;
}

function initDb({ reset = false } = {}) {
  const db = getDb();

  if (reset) {
    transaction((conn) => TABLES.forEach((t) => conn.exec(`DROP TABLE IF EXISTS ${t}`)));
  }

  db.exec(SCHEMA);
  migrate(db);
  const adminCreated = ensureAdmin(db);

  const { n } = db.prepare('SELECT COUNT(*) AS n FROM categorias').get();
  const seeded = n === 0 ? transaction((conn) => seed(conn)) : null;
  ordenDesdeUno(db); // después de los datos iniciales: en una base nueva ya nacen desde 1

  return { seeded, adminCreated };
}

module.exports = { initDb };
