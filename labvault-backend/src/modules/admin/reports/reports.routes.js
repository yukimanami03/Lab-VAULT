const router = require('express').Router();
const ctrl = require('./reports.controller');

router.get('/summary', ctrl.summary);
router.get('/transactions', ctrl.transactions);
router.get('/export.csv', ctrl.exportCsv);

module.exports = router;
