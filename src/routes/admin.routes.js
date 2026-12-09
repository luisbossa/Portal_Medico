/* Panel de administración (/admin). Todo, salvo el inicio de sesión, exige sesión. */
const express = require('express');
const session = require('../middlewares/session');
const csrf = require('../middlewares/csrf');
const flash = require('../middlewares/flash');
const { requireAuth, redirectIfAuth } = require('../middlewares/auth');
const { ICONOS, COLORES, TIPOS_RECURSO } = require('../config/catalogos');

const auth = require('../controllers/admin/auth.controller');
const dashboard = require('../controllers/admin/dashboard.controller');
const protocolos = require('../controllers/admin/protocolos.controller');
const categorias = require('../controllers/admin/categorias.controller');
const enlaces = require('../controllers/admin/enlaces.controller');
const cuenta = require('../controllers/admin/cuenta.controller');
const configuracion = require('../controllers/admin/configuracion.controller');

const router = express.Router();

router.use(session);
router.use(express.urlencoded({ extended: true, limit: '200kb' }));
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store'); // páginas privadas: no guardarlas en caché
  Object.assign(res.locals, { layout: 'layouts/admin', section: '', ICONOS, COLORES, TIPOS_RECURSO });
  next();
});
router.use(flash);
router.use(csrf);

// Acceso
router.get('/sesion', auth.sessionStatus); // token para la ventana emergente del portal
router.get('/login', redirectIfAuth, auth.showLogin);
router.post('/login', redirectIfAuth, auth.login);

router.use(requireAuth);
router.post('/salir', auth.logout);

// Resumen
router.get('/', dashboard.index);

// Protocolos
router.get('/protocolos', protocolos.index);
router.get('/protocolos/nuevo', protocolos.newForm);
router.post('/protocolos', protocolos.create);
router.get('/protocolos/:id/editar', protocolos.editForm);
router.post('/protocolos/:id', protocolos.update);
router.post('/protocolos/:id/eliminar', protocolos.remove);

// Categorías
router.get('/categorias', categorias.index);
router.get('/categorias/nueva', categorias.newForm);
router.post('/categorias', categorias.create);
router.get('/categorias/:id/editar', categorias.editForm);
router.post('/categorias/:id', categorias.update);
router.post('/categorias/:id/eliminar', categorias.remove);

// Enlaces
router.get('/enlaces', enlaces.index);
router.get('/enlaces/nuevo', enlaces.newForm);
router.post('/enlaces', enlaces.create);
router.get('/enlaces/:id/editar', enlaces.editForm);
router.post('/enlaces/:id', enlaces.update);
router.post('/enlaces/:id/eliminar', enlaces.remove);

// Cuenta
router.get('/cuenta', cuenta.show);
router.post('/cuenta', cuenta.update);

// Configuración del portal (tema de color)
router.get('/configuracion', configuracion.show);
router.post('/configuracion', configuracion.update);

module.exports = router;
