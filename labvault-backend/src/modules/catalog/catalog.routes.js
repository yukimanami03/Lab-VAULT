const router = require('express').Router();
const { requireStudent } = require('../../middleware/auth');
const ctrl = require('./catalog.controller');

router.use(requireStudent);

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);

module.exports = router;
