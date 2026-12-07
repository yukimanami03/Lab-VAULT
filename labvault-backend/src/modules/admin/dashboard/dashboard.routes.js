const router = require('express').Router();
const ctrl = require('./dashboard.controller');

router.get('/', ctrl.get);

module.exports = router;
