const router = require('express').Router();
const { requireStudent } = require('../../middleware/auth');
const ctrl = require('./requests.controller');

router.use(requireStudent);

router.get('/', ctrl.list);
router.get('/summary', ctrl.summary); // keep above '/:id'
router.post('/', ctrl.create);
router.get('/:id', ctrl.get);
router.patch('/:id/cancel', ctrl.cancel);

module.exports = router;
