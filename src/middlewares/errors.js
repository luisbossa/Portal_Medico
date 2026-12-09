/* Página no encontrada y errores. La API responde en JSON; el panel y el
   portal, con su propia vista. */
const config = require('../config');

const isApi = (req) => req.originalUrl.startsWith('/api/') || req.originalUrl === '/api';
const inAdmin = (res) => Boolean(res.locals.user); // dentro del panel con sesión iniciada

function notFound(req, res) {
  res.status(404);
  if (isApi(req)) return res.json({ error: 'Recurso no encontrado' });
  if (inAdmin(res)) return res.render('admin/404', { title: 'No encontrado' });
  res.render('pages/404', { title: 'Página no encontrada', layout: 'layouts/main' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  if (res.headersSent) return;

  res.status(status);
  if (isApi(req)) {
    return res.json({ error: status >= 500 ? 'Error interno del servidor' : err.message });
  }
  res.render('pages/error', {
    title: 'Error',
    layout: inAdmin(res) ? 'layouts/admin' : 'layouts/main',
    status,
    detail: config.isProduction ? null : err.stack
  });
}

module.exports = { notFound, errorHandler };
