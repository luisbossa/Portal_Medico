/* Configuración de la aplicación Express */
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const config = require('./config');
const security = require('./middlewares/security');
const locals = require('./middlewares/locals');
const { notFound, errorHandler } = require('./middlewares/errors');
const routes = require('./routes');

const app = express();

app.disable('x-powered-by');
// Detrás de un proxy (nginx, IIS) la IP real y el HTTPS llegan en cabeceras X-Forwarded-*.
// En IIS se activa siempre: por la tubería de iisnode no hay IP remota y, sin esto,
// todos los usuarios compartirían el bloqueo de intentos de acceso.
if (process.env.TRUST_PROXY === '1' || config.isIIS) app.set('trust proxy', 1);

// iisnode avisa del HTTPS con x-iisnode-https (promoteServerVars en web.config):
// se traduce a X-Forwarded-Proto para que req.secure y la cookie segura funcionen.
if (config.isIIS) {
  app.use((req, res, next) => {
    if (req.headers['x-iisnode-https'] === 'on') req.headers['x-forwarded-proto'] = 'https';
    next();
  });
}

// Vistas: EJS con layout común (views/layouts/main.ejs)
app.set('view engine', 'ejs');
app.set('views', config.paths.views);
app.use(expressLayouts);
app.set('layout', 'layouts/main');

app.use(security);

// Archivos estáticos: CSS, JS, imágenes y documentos (public/)
// Los archivos pedidos con versión (?v=..., ver asset() en middlewares/locals.js)
// se guardan un año sin revalidar: al cambiar el archivo cambia la dirección.
app.use(express.static(config.paths.public, {
  maxAge: config.isProduction ? '7d' : 0,
  setHeaders(res, filePath) {
    // El service worker y la página sin conexión se revisan siempre: así llegan sus actualizaciones
    if (/[\\/](sw\.js|offline\.html)$/.test(filePath)) {
      res.setHeader('Cache-Control', 'no-cache');
      return;
    }
    if (res.req && res.req.query && res.req.query.v) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));

app.use(locals);
app.use(routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
