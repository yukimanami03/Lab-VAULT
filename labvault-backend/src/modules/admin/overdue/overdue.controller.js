const asyncHandler = require('../../../utils/asyncHandler');
const service = require('./overdue.service');

exports.list = asyncHandler(async (req, res) => {
  const items = await service.listOverdue();
  res.json({ items, count: items.length });
});

exports.scan = asyncHandler(async (req, res) => {
  res.json(await service.runScan(req.auth.id, req.body));
});
