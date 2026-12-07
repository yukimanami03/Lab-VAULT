const router = require('express').Router();
const ctrl = require('./overdue.controller');

router.get('/', ctrl.list);
router.post('/scan', ctrl.scan);

module.exports = router;
