const router = require('express').Router();
const { authenticate } = require('../../middleware/auth');
const { authLimiter, idCheckLimiter } = require('../../middleware/rateLimit');
const ctrl = require('./auth.controller');

router.get('/status', ctrl.status);
router.post('/setup-admin', authLimiter, ctrl.setupAdmin);
router.get('/student/check-id', idCheckLimiter, ctrl.checkStudentId);
router.post('/student/register', authLimiter, ctrl.registerStudent);
router.post('/student/login', authLimiter, ctrl.loginStudent);
router.post('/admin/login', authLimiter, ctrl.loginAdmin);
router.get('/me', authenticate, ctrl.me);

module.exports = router;
