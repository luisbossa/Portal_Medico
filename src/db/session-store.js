/* Almacén de sesiones de express-session sobre SQLite (tabla "sesiones") */
const session = require('express-session');
const { prepare } = require('./connection');

const PRUNE_EVERY_MS = 15 * 60 * 1000;

class SQLiteStore extends session.Store {
  constructor({ ttlMs }) {
    super();
    this.ttlMs = ttlMs;
    // Borra periódicamente las sesiones vencidas (no impide que el proceso termine)
    this.timer = setInterval(() => this.prune(), PRUNE_EVERY_MS);
    this.timer.unref();
  }

  expiresAt(sess) {
    const expires = sess && sess.cookie && sess.cookie.expires;
    return expires ? new Date(expires).getTime() : Date.now() + this.ttlMs;
  }

  get(sid, cb) {
    try {
      const row = prepare('SELECT data, expira FROM sesiones WHERE sid = ?').get(sid);
      if (!row || row.expira < Date.now()) return cb(null, null);
      cb(null, JSON.parse(row.data));
    } catch (err) {
      cb(err);
    }
  }

  set(sid, sess, cb = () => {}) {
    try {
      prepare(`
        INSERT INTO sesiones (sid, data, expira) VALUES (?, ?, ?)
        ON CONFLICT (sid) DO UPDATE SET data = excluded.data, expira = excluded.expira
      `).run(sid, JSON.stringify(sess), this.expiresAt(sess));
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  touch(sid, sess, cb = () => {}) {
    try {
      prepare('UPDATE sesiones SET expira = ? WHERE sid = ?').run(this.expiresAt(sess), sid);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  destroy(sid, cb = () => {}) {
    try {
      prepare('DELETE FROM sesiones WHERE sid = ?').run(sid);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  prune() {
    try {
      prepare('DELETE FROM sesiones WHERE expira < ?').run(Date.now());
    } catch (err) {
      console.error('No se pudieron limpiar las sesiones vencidas:', err.message);
    }
  }
}

module.exports = SQLiteStore;
