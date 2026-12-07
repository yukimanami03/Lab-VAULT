const asyncHandler = require('../../../utils/asyncHandler');
const service = require('./audit.service');

exports.list = asyncHandler(async (req, res) => {
  res.json(await service.listAuditLog(req.query));
});
