const router = require('express').Router();
const { requireStudent } = require('../../middleware/auth');
const ctrl = require('./history.controller');

router.use(requireStudent);

router.get('/', ctrl.get);

module.exports = router;
