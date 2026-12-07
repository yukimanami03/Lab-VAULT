const router = require('express').Router();
const { authenticate } = require('../../middleware/auth');
const ctrl = require('./lookups.controller');

// Public: the register form needs the program list before anyone is logged in.
router.get('/programs', ctrl.programs);

// Logged-in users (student or admin): dropdown data
router.get('/categories', authenticate, ctrl.categories);
router.get('/conditions', authenticate, ctrl.conditions);
router.get('/locations', authenticate, ctrl.locations);
router.get('/statuses', authenticate, ctrl.statuses);

module.exports = router;
