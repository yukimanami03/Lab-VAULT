const router = require('express').Router();
const { requireStudent } = require('../../middleware/auth');
const ctrl = require('./waitlist.controller');

router.use(requireStudent);

router.get('/', ctrl.list);
router.post('/', ctrl.join);
router.delete('/:equipmentId', ctrl.leave);

module.exports = router;
