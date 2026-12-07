const router = require('express').Router();
const ctrl = require('./settings.controller');

router.get('/profile', ctrl.getProfile);
router.put('/profile', ctrl.updateProfile);
router.put('/password', ctrl.changePassword);

module.exports = router;
