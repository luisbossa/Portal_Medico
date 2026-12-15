/* Crea las tablas, aplica cambios a bases anteriores, carga los datos iniciales
   si la base está vacía y crea el administrador si no hay ninguno. */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const { getDb, transaction } = require('./connection');
const { seed } = require('./seeds');
const protocolosIniciales = require('./seeds/protocolos');
const documentosEdo = require('./seeds/edo-documentos');
const { ICONOS_PROTOCOLO, TIPOS_RECURSO } = require('../config/catalogos');
const { hashPasswordSync } = require('../utils/password');

const SCHEMA = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
const TABLES = ['recursos', 'protocolos', 'categorias', 'enlaces', 'usuarios', 'sesiones', 'ajustes']; // orden seguro para borrar

// Colores de las categorías iniciales, para bases creadas antes de existir la columna
const COLORES_INICIALES = { cronicas: 'rosa', materno: 'ambar', infecciosas: 'verde', oncologia: 'morado', mental: 'azul' };

const hasColumn = (db, table, column) =>
  db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column);

const tableSql = (db, table) =>
  (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table) || {}).sql || '';

// Tareas que se hacen una sola vez: quedan anotadas en ajustes con su clave
function unaVez(db, clave, fn) {
  if (db.prepare('SELECT 1 FROM ajustes WHERE clave = ?').get(clave)) return;
  transaction((conn) => {
    fn(conn);
    conn.prepare("INSERT INTO ajustes (clave, valor) VALUES (?, '1')").run(clave);
  });
}

/* ---------- Columnas agregadas en versiones posteriores ---------- */
function migrarColumnas(db) {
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
}

/* ---------- Tipos de documento ----------
   Los tipos válidos son los de TIPOS_RECURSO (config/catalogos.js) y deben coincidir
   con el CHECK de recursos en schema.sql. Si la base tiene otra regla (versiones con
   tabla, video, infografía…), se borran los documentos de tipos que ya no existen y
   la tabla se reconstruye: SQLite no permite cambiar un CHECK. */
const TIPOS = TIPOS_RECURSO.map((t) => t.id);
const CHECK_TIPOS = `CHECK (tipo IN (${TIPOS.map((t) => `'${t}'`).join(', ')}))`;
const RECURSOS_DDL = /CREATE TABLE IF NOT EXISTS recursos \([\s\S]*?\n\);/.exec(SCHEMA)[0];

function migrarTiposDocumento(db) {
  if (!RECURSOS_DDL.includes(CHECK_TIPOS)) {
    throw new Error('schema.sql: el CHECK de recursos no coincide con TIPOS_RECURSO de config/catalogos.js');
  }
  if (tableSql(db, 'recursos').includes(CHECK_TIPOS)) return;
  transaction((conn) => {
    conn.exec(`
      DELETE FROM recursos WHERE tipo NOT IN (${TIPOS.map((t) => `'${t}'`).join(', ')});
      ${RECURSOS_DDL.replace('IF NOT EXISTS recursos', 'recursos_nueva')}
      INSERT INTO recursos_nueva (id, protocolo_id, tipo, texto, url, orden)
        SELECT id, protocolo_id, tipo, texto, url, orden FROM recursos;
      DROP TABLE recursos;
      ALTER TABLE recursos_nueva RENAME TO recursos;
      CREATE INDEX IF NOT EXISTS idx_recursos_protocolo ON recursos (protocolo_id, orden);
    `);
  });
}

/* ---------- Ajustes de datos (una sola vez) ---------- */

// El orden empieza en 1 (antes en 0): se renumera 1, 2, 3… respetando el orden
// en que ya se mostraba cada lista.
function ordenDesdeUno(db) {
  const renumerar = (tabla, grupo, desempate) => `
    UPDATE ${tabla} SET orden = n.pos
    FROM (SELECT id, ROW_NUMBER() OVER (${grupo ? `PARTITION BY ${grupo} ` : ''}ORDER BY orden, ${desempate}) AS pos FROM ${tabla}) AS n
    WHERE ${tabla}.id = n.id;`;
  unaVez(db, 'orden_desde_1', (conn) => conn.exec(
    renumerar('categorias', '', 'nombre') +
    renumerar('enlaces', '', 'titulo') +
    renumerar('protocolos', 'categoria_id', 'titulo') +
    renumerar('recursos', 'protocolo_id', 'id')
  ));
}

// Reemplaza los documentos de la tarjeta de declaración obligatoria por los de
// seeds/edo-documentos.js (todos, o solo los de un tipo)
function reemplazarDocumentosEdo(conn, tipo) {
  if (!conn.prepare("SELECT 1 FROM protocolos WHERE id = 'edo'").get()) return;
  const docs = tipo ? documentosEdo.filter((r) => r.tipo === tipo) : documentosEdo;
  if (tipo) conn.prepare("DELETE FROM recursos WHERE protocolo_id = 'edo' AND tipo = ?").run(tipo);
  else conn.prepare("DELETE FROM recursos WHERE protocolo_id = 'edo'").run();
  const desde = conn.prepare("SELECT COALESCE(MAX(orden), 0) AS n FROM recursos WHERE protocolo_id = 'edo'").get().n;
  const insert = conn.prepare('INSERT INTO recursos (protocolo_id, tipo, texto, url, orden) VALUES (?, ?, ?, ?, ?)');
  docs.forEach((r, i) => insert.run('edo', r.tipo, r.texto, r.url, desde + i + 1));
  conn.prepare("UPDATE protocolos SET actualizado = datetime('now') WHERE id = 'edo'").run();
}

// Tarjeta «Enfermedades de declaración obligatoria» en bases que ya tenían datos:
// se agrega al inicio de su categoría y se cargan sus documentos. Cada paso se hace
// una sola vez: si después se edita o se borra desde el panel, no se vuelve a tocar.
// En una base nueva ya viene en los datos iniciales: solo quedan las marcas.
function cargarEdo(db, baseNueva) {
  unaVez(db, 'edo_agregado', (conn) => {
    const edo = protocolosIniciales.find((p) => p.id === 'edo');
    const hayCategoria = conn.prepare('SELECT 1 FROM categorias WHERE id = ?').get(edo.categoria);
    const yaExiste = conn.prepare('SELECT 1 FROM protocolos WHERE id = ?').get(edo.id);
    if (!hayCategoria || yaExiste) return;
    conn.prepare('UPDATE protocolos SET orden = orden + 1 WHERE categoria_id = ?').run(edo.categoria);
    conn.prepare('INSERT INTO protocolos (id, titulo, categoria_id, claves, icono, orden) VALUES (?, ?, ?, ?, ?, 1)')
      .run(edo.id, edo.titulo, edo.categoria, edo.claves, ICONOS_PROTOCOLO[edo.id] || '');
    reemplazarDocumentosEdo(conn);
  });
  unaVez(db, 'edo_documentos_v1', (conn) => { if (!baseNueva) reemplazarDocumentosEdo(conn); });
  unaVez(db, 'edo_papeleria_v1', (conn) => { if (!baseNueva) reemplazarDocumentosEdo(conn, 'papeleria'); });
  // Boletas INCIENSA en su propia carpeta y la R-85 ya con archivo: solo se cambian
  // esas dos filas, para no perder otras ediciones hechas desde el panel.
  unaVez(db, 'edo_boletas_v1', (conn) => {
    if (baseNueva) return;
    const boletas = documentosEdo.filter((r) => r.texto.startsWith('Boletas INCIENSA'));
    const update = conn.prepare("UPDATE recursos SET texto = ?, url = ? WHERE protocolo_id = 'edo' AND texto LIKE ?");
    let cambios = 0;
    for (const r of boletas) cambios += update.run(r.texto, r.url, r.texto.slice(0, r.texto.search(/[:(]|$/)).trim() + '%').changes;
    if (cambios) conn.prepare("UPDATE protocolos SET actualizado = datetime('now') WHERE id = 'edo'").run();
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
  migrarColumnas(db);
  migrarTiposDocumento(db);
  const adminCreated = ensureAdmin(db);

  const { n } = db.prepare('SELECT COUNT(*) AS n FROM categorias').get();
  const seeded = n === 0 ? transaction((conn) => seed(conn)) : null;
  ordenDesdeUno(db); // después de los datos iniciales: en una base nueva ya nacen desde 1
  cargarEdo(db, Boolean(seeded));

  return { seeded, adminCreated };
}

module.exports = { initDb };
