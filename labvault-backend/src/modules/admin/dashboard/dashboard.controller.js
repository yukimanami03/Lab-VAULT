const asyncHandler = require('../../../utils/asyncHandler');
const service = require('./dashboard.service');

exports.get = asyncHandler(async (req, res) => {
  res.json(await service.getDashboard());
});
