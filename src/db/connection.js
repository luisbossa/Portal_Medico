/* Conexión única a SQLite (módulo nativo node:sqlite, sin dependencias) */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('../config');

let db = null;
const statements = new Map();

function getDb() {
  if (!db) {
    fs.mkdirSync(path.dirname(config.db.file), { recursive: true });
    db = new DatabaseSync(config.db.file);
    db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  }
  return db;
}

// Sentencias preparadas reutilizables (se compilan una sola vez)
function prepare(sql) {
  if (!statements.has(sql)) statements.set(sql, getDb().prepare(sql));
  return statements.get(sql);
}

// Ejecuta fn dentro de una transacción
function transaction(fn) {
  const conn = getDb();
  conn.exec('BEGIN');
  try {
    const result = fn(conn);
    conn.exec('COMMIT');
    return result;
  } catch (err) {
    conn.exec('ROLLBACK');
    throw err;
  }
}

function closeDb() {
  if (db) {
    statements.clear();
    db.close();
    db = null;
  }
}

module.exports = { getDb, prepare, transaction, closeDb };
