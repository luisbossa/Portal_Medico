const { Router } = require('express');
const webRoutes = require('./web.routes');
const apiRoutes = require('./api.routes');
const adminRoutes = require('./admin.routes');

const router = Router();

router.use('/api', apiRoutes);
router.use('/admin', adminRoutes);
router.use('/', webRoutes);

module.exports = router;
