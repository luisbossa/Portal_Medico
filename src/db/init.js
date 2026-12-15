/* Crea las tablas, aplica cambios a bases anteriores, carga los datos iniciales
   si la base está vacía y crea el administrador si no hay ninguno. */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const { getDb, transaction } = require('./connection');
const { seed } = require('./seeds');
const protocolosIniciales = require('./seeds/protocolos');
const { ICONOS_PROTOCOLO } = require('../config/catalogos');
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

  // Ilustración propia de cada protocolo: a los de los datos iniciales se les pone la suya
  if (!hasColumn(db, 'protocolos', 'icono')) {
    transaction((conn) => {
      conn.exec("ALTER TABLE protocolos ADD COLUMN icono TEXT NOT NULL DEFAULT ''");
      const update = conn.prepare('UPDATE protocolos SET icono = ? WHERE id = ?');
      Object.entries(ICONOS_PROTOCOLO).forEach(([id, icono]) => update.run(icono, id));
    });
  }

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

  // Tipos «lineamiento» y «papelería» (tarjeta de enfermedades de declaración obligatoria):
  // se reconstruye la tabla conservando todos los documentos
  const recursosSql = (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'recursos'").get() || {}).sql;
  if (recursosSql && !recursosSql.includes("'lineamiento'")) {
    transaction((conn) => {
      conn.exec(`
        CREATE TABLE recursos_nueva (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          protocolo_id  TEXT NOT NULL REFERENCES protocolos(id) ON UPDATE CASCADE ON DELETE CASCADE,
          tipo          TEXT NOT NULL CHECK (tipo IN ('protocolo', 'pdf', 'tabla', 'video', 'lineamiento', 'papeleria')),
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

// Bases que ya tenían datos: agrega una sola vez la tarjeta de enfermedades de
// declaración obligatoria al inicio de «Enfermedades infecciosas». Queda anotado en
// ajustes: si después se borra desde el panel, no vuelve a aparecer.
// Ya no hay documentos de tipo tabla ni video: se borran y la tabla se reconstruye
// para que solo acepte PDF, lineamiento y papelería.
function quitarTablasYVideos(db) {
  const { sql } = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'recursos'").get() || {};
  if (!sql || !sql.includes("'video'")) return;
  transaction((conn) => {
    conn.exec(`
      DELETE FROM recursos WHERE tipo NOT IN ('protocolo', 'lineamiento', 'papeleria');
      CREATE TABLE recursos_nueva (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        protocolo_id  TEXT NOT NULL REFERENCES protocolos(id) ON UPDATE CASCADE ON DELETE CASCADE,
        tipo          TEXT NOT NULL CHECK (tipo IN ('protocolo', 'lineamiento', 'papeleria')),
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

// Carga una sola vez los PDF de epidemiología en la tarjeta de declaración obligatoria
// (reemplaza los documentos de ejemplo). Después se editan desde el panel.
function cargarDocumentosEdo(db, baseNueva) {
  if (db.prepare("SELECT 1 FROM ajustes WHERE clave = 'edo_documentos_v1'").get()) return;
  const documentos = require('./seeds/edo-documentos');
  transaction((conn) => {
    if (!baseNueva && conn.prepare("SELECT 1 FROM protocolos WHERE id = 'edo'").get()) {
      conn.prepare("DELETE FROM recursos WHERE protocolo_id = 'edo'").run();
      const insert = conn.prepare('INSERT INTO recursos (protocolo_id, tipo, texto, url, orden) VALUES (?, ?, ?, ?, ?)');
      documentos.forEach((r, i) => insert.run('edo', r.tipo, r.texto, r.url, i + 1));
      conn.prepare("UPDATE protocolos SET actualizado = datetime('now') WHERE id = 'edo'").run();
    }
    conn.prepare("INSERT INTO ajustes (clave, valor) VALUES ('edo_documentos_v1', '1')").run();
  });
}

// Papelería de la tarjeta de declaración obligatoria: fichas de investigación y
// boletas de INCIENSA (carpeta «Fichas Investigaciones»). Se cargan una sola vez.
function cargarPapeleriaEdo(db, baseNueva) {
  if (db.prepare("SELECT 1 FROM ajustes WHERE clave = 'edo_papeleria_v1'").get()) return;
  const papeleria = require('./seeds/edo-documentos').filter((r) => r.tipo === 'papeleria');
  transaction((conn) => {
    if (!baseNueva && conn.prepare("SELECT 1 FROM protocolos WHERE id = 'edo'").get()) {
      conn.prepare("DELETE FROM recursos WHERE protocolo_id = 'edo' AND tipo = 'papeleria'").run();
      const desde = conn.prepare("SELECT COALESCE(MAX(orden), 0) AS n FROM recursos WHERE protocolo_id = 'edo'").get().n;
      const insert = conn.prepare('INSERT INTO recursos (protocolo_id, tipo, texto, url, orden) VALUES (?, ?, ?, ?, ?)');
      papeleria.forEach((r, i) => insert.run('edo', r.tipo, r.texto, r.url, desde + i + 1));
      conn.prepare("UPDATE protocolos SET actualizado = datetime('now') WHERE id = 'edo'").run();
    }
    conn.prepare("INSERT INTO ajustes (clave, valor) VALUES ('edo_papeleria_v1', '1')").run();
  });
}

function agregarEdo(db) {
  if (db.prepare("SELECT 1 FROM ajustes WHERE clave = 'edo_agregado'").get()) return;
  const edo = protocolosIniciales.find((p) => p.id === 'edo');
  const hayCategoria = db.prepare('SELECT 1 FROM categorias WHERE id = ?').get(edo.categoria);
  const yaExiste = db.prepare('SELECT 1 FROM protocolos WHERE id = ?').get(edo.id);
  transaction((conn) => {
    if (hayCategoria && !yaExiste) {
      conn.prepare('UPDATE protocolos SET orden = orden + 1 WHERE categoria_id = ?').run(edo.categoria);
      conn.prepare('INSERT INTO protocolos (id, titulo, categoria_id, claves, icono, orden) VALUES (?, ?, ?, ?, ?, 1)')
        .run(edo.id, edo.titulo, edo.categoria, edo.claves, ICONOS_PROTOCOLO[edo.id] || '');
      const insert = conn.prepare('INSERT INTO recursos (protocolo_id, tipo, texto, url, orden) VALUES (?, ?, ?, ?, ?)');
      edo.recursos.forEach((r, i) => insert.run(edo.id, r.tipo, r.texto, r.url, i + 1));
    }
    conn.prepare("INSERT INTO ajustes (clave, valor) VALUES ('edo_agregado', '1')").run();
  });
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
  quitarTablasYVideos(db);
  const adminCreated = ensureAdmin(db);

  const { n } = db.prepare('SELECT COUNT(*) AS n FROM categorias').get();
  const seeded = n === 0 ? transaction((conn) => seed(conn)) : null;
  ordenDesdeUno(db); // después de los datos iniciales: en una base nueva ya nacen desde 1
  agregarEdo(db);    // en una base nueva ya viene en los datos iniciales: solo deja la marca
  cargarDocumentosEdo(db, Boolean(seeded)); // base nueva: ya los trae, solo deja la marca
  cargarPapeleriaEdo(db, Boolean(seeded));

  return { seeded, adminCreated };
}

module.exports = { initDb };
