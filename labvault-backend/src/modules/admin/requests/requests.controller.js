const asyncHandler = require('../../../utils/asyncHandler');
const { parseId } = require('../../../utils/validators');
const service = require('./requests.service');

exports.list = asyncHandler(async (req, res) => {
  res.json(await service.listRequests(req.query));
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ request: await service.getRequest(parseId(req.params.id)) });
});

exports.approve = asyncHandler(async (req, res) => {
  const request = await service.approve(req.auth.id, parseId(req.params.id));
  res.json({ message: 'Request approved', request });
});

exports.reject = asyncHandler(async (req, res) => {
  const request = await service.reject(req.auth.id, parseId(req.params.id), req.body);
  res.json({ message: 'Request rejected', request });
});

exports.markBorrowed = asyncHandler(async (req, res) => {
  const request = await service.markBorrowed(req.auth.id, parseId(req.params.id));
  res.json({ message: 'Marked as borrowed', request });
});

exports.markReturned = asyncHandler(async (req, res) => {
  const result = await service.markReturned(req.auth.id, parseId(req.params.id), req.body);
  res.json({ message: 'Marked as returned', ...result });
});
