const router = require('express').Router();
const { uploadEquipmentPhoto } = require('../../../middleware/upload');
const ctrl = require('./equipment.controller');

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.post('/', uploadEquipmentPhoto, ctrl.create); // multipart/form-data (field "photo") or JSON
router.put('/:id', uploadEquipmentPhoto, ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
