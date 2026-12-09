const { Router } = require('express');
const protocolos = require('../controllers/protocolos.controller');
const enlaces = require('../controllers/enlaces.controller');

const router = Router();

// La biblioteca de protocolos es la página principal
router.get('/', protocolos.index);
// Dirección antigua: redirige conservando la búsqueda y la categoría (?q=…&categoria=…)
router.get('/protocolos', (req, res) => {
  const i = req.originalUrl.indexOf('?');
  res.redirect(301, '/' + (i >= 0 ? req.originalUrl.slice(i) : ''));
});
router.get('/enlaces', enlaces.index);

// Manifiesto de la app instalable: el color sigue al tema elegido en el panel
router.get('/manifest.webmanifest', (req, res) => {
  const color = res.locals.temaInfo.muestra[0];
  res.set('Cache-Control', 'no-cache');
  res.type('application/manifest+json').send(JSON.stringify({
    name: `${res.locals.site.nombre} — ${res.locals.site.clinica}`,
    short_name: 'Portal Médicos',
    description: res.locals.site.descripcion,
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f3f5f8',
    theme_color: color,
    icons: [
      { src: '/img/app/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/img/app/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/img/app/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ],
    shortcuts: [
      { name: 'Mis favoritos', url: '/?categoria=favoritos' },
      { name: 'Vistos recientemente', url: '/?categoria=recientes' },
      { name: 'Enlaces', url: '/enlaces' }
    ]
  }));
});

module.exports = router;
