const router = require('express').Router();
const ctrl = require('./students.controller');

router.get('/', ctrl.list);
router.get('/:studentId', ctrl.get);
router.post('/:studentId/block', ctrl.block);
router.post('/:studentId/unblock', ctrl.unblock);
router.delete('/:studentId', ctrl.remove);

module.exports = router;
