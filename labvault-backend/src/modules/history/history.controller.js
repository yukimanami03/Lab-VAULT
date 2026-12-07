const asyncHandler = require('../../utils/asyncHandler');
const service = require('./history.service');

exports.get = asyncHandler(async (req, res) => {
  res.json(await service.getHistory(req.auth.id, req.query));
});
