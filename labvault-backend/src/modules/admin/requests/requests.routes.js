const router = require('express').Router();
const ctrl = require('./requests.controller');

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.patch('/:id/approve', ctrl.approve);
router.patch('/:id/reject', ctrl.reject);
router.patch('/:id/borrowed', ctrl.markBorrowed);
router.patch('/:id/returned', ctrl.markReturned);

module.exports = router;
