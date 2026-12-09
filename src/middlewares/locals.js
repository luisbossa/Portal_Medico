/* Variables y ayudas disponibles en todas las vistas */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const Ajuste = require('../models/ajuste.model');
const { buscarTono } = require('../config/catalogos');

// Archivos estáticos con versión: /css/base.css -> /css/base.css?v=lx3k9a
// La versión cambia cuando cambia el archivo, así el navegador puede guardarlo
// en caché sin volver a preguntar al servidor en cada cambio de pestaña.
// En producción la versión se calcula una vez; en desarrollo, en cada página.
const versions = new Map();
function asset(url) {
  if (config.isProduction && versions.has(url)) return versions.get(url);
  let versioned = url;
  try {
    const stat = fs.statSync(path.join(config.paths.public, url));
    versioned = `${url}?v=${Math.round(stat.mtimeMs).toString(36)}`;
  } catch {
    // si el archivo no existe se usa la dirección tal cual
  }
  versions.set(url, versioned);
  return versioned;
}

const escapeAttr = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Icono del sprite SVG (partials/icons.ejs). Usar con <%- icon('i-file') %>
const icon = (id, extra = '') =>
  `<svg class="icon${extra ? ' ' + escapeAttr(extra) : ''}" aria-hidden="true"><use href="#${escapeAttr(id)}"/></svg>`;

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Objeto como JSON seguro para incrustar en <script type="application/json">
const json = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

function locals(req, res, next) {
  const tema = Ajuste.tema(); // tema de color elegido en /admin/configuracion
  Object.assign(res.locals, {
    tema,
    temaInfo: buscarTono(tema),
    site: config.site,
    title: '',
    currentPage: '',
    year: new Date().getFullYear(),
    icon,
    asset,
    plural,
    json
  });
  next();
}

module.exports = locals;
