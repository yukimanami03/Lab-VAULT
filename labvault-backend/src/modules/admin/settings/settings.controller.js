const asyncHandler = require('../../../utils/asyncHandler');
const service = require('./settings.service');

exports.getProfile = asyncHandler(async (req, res) => {
  res.json({ profile: await service.getProfile(req.auth.id) });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const profile = await service.updateProfile(req.auth.id, req.body);
  res.json({ message: 'Custodian profile saved', profile });
});

exports.changePassword = asyncHandler(async (req, res) => {
  await service.changePassword(req.auth.id, req.body);
  res.json({ message: 'Password updated' });
});
