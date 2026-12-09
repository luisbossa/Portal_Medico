/* Sesión del panel de administración (cookie firmada + sesiones en SQLite) */
const session = require('express-session');
const config = require('../config');
const SQLiteStore = require('../db/session-store');

module.exports = session({
  name: 'portal.sid',
  secret: config.session.secret,
  store: new SQLiteStore({ ttlMs: config.session.maxAgeMs }),
  resave: false,
  saveUninitialized: false,
  rolling: true, // cada visita renueva el plazo de 8 horas
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: 'auto', // solo por HTTPS cuando la conexión lo es
    maxAge: config.session.maxAgeMs,
    path: '/admin'
  }
});
