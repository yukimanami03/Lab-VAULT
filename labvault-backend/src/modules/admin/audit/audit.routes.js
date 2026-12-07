const router = require('express').Router();
const ctrl = require('./audit.controller');

router.get('/', ctrl.list);

module.exports = router;
