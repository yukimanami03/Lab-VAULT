const router = require('express').Router();
const { requireAdmin } = require('../../middleware/auth');

// One check protects every admin route below.
router.use(requireAdmin);

router.use('/dashboard', require('./dashboard/dashboard.routes'));
router.use('/requests', require('./requests/requests.routes'));
router.use('/overdue', require('./overdue/overdue.routes'));
router.use('/equipment', require('./equipment/equipment.routes'));
router.use('/students', require('./students/students.routes'));
router.use('/reports', require('./reports/reports.routes'));
router.use('/settings', require('./settings/settings.routes'));
router.use('/audit', require('./audit/audit.routes'));

module.exports = router;
