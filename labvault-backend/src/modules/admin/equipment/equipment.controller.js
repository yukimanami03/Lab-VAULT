const asyncHandler = require('../../../utils/asyncHandler');
const { parseId } = require('../../../utils/validators');
const { assertImageFile, publicPathFor, removeUploadedFile } = require('../../../middleware/upload');
const service = require('./equipment.service');

exports.list = asyncHandler(async (req, res) => {
  res.json(await service.listEquipment(req.query));
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ item: await service.getEquipment(parseId(req.params.id)) });
});

// For create and update: if anything fails after the photo was saved, delete the photo again.
exports.create = asyncHandler(async (req, res) => {
  try {
    await assertImageFile(req.file);
    const item = await service.createEquipment(req.auth.id, req.body, req.file ? publicPathFor(req.file) : null);
    res.status(201).json({ message: 'Equipment added', item });
  } catch (err) {
    await removeUploadedFile(req.file);
    throw err;
  }
});

exports.update = asyncHandler(async (req, res) => {
  try {
    await assertImageFile(req.file);
    const item = await service.updateEquipment(req.auth.id, parseId(req.params.id), req.body, req.file ? publicPathFor(req.file) : null);
    res.json({ message: 'Equipment updated', item });
  } catch (err) {
    await removeUploadedFile(req.file);
    throw err;
  }
});

exports.remove = asyncHandler(async (req, res) => {
  const mode = await service.deleteEquipment(req.auth.id, parseId(req.params.id));
  res.json({
    message: mode === 'deleted' ? 'Equipment deleted' : 'Equipment removed from the catalog (history kept for reports)',
    mode,
  });
});
