const { Router } = require('express');
const api = require('../controllers/api.controller');

const router = Router();

router.get('/health', api.health);
router.get('/categorias', api.categorias);
router.get('/protocolos', api.protocolos);
router.get('/protocolos/:id', api.protocolo);
router.get('/enlaces', api.enlaces);

module.exports = router;
