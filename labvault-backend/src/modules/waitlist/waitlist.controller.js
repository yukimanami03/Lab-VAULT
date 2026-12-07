const asyncHandler = require('../../utils/asyncHandler');
const AppError = require('../../utils/AppError');
const { parseId } = require('../../utils/validators');
const service = require('./waitlist.service');

exports.list = asyncHandler(async (req, res) => {
  const items = await service.listOwnWaitlist(req.auth.id);
  res.json({ items, queued: items.length });
});

exports.join = asyncHandler(async (req, res) => {
  if (!req.body || req.body.equipmentId === undefined) throw AppError.badRequest('equipmentId is required');
  const items = await service.joinWaitlist(req.auth.id, parseId(req.body.equipmentId, 'equipmentId'));
  res.status(201).json({ message: 'You joined the waitlist. You will be notified when it is returned in Good condition.', items, queued: items.length });
});

exports.leave = asyncHandler(async (req, res) => {
  const items = await service.leaveWaitlist(req.auth.id, parseId(req.params.equipmentId, 'equipmentId'));
  res.json({ message: 'You left the waitlist', items, queued: items.length });
});
