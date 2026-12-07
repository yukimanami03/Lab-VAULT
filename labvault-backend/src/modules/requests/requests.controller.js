const asyncHandler = require('../../utils/asyncHandler');
const { parseId } = require('../../utils/validators');
const service = require('./requests.service');

exports.list = asyncHandler(async (req, res) => {
  res.json(await service.listOwnRequests(req.auth.id, req.query));
});

exports.summary = asyncHandler(async (req, res) => {
  res.json(await service.getSummary(req.auth.id));
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ request: await service.getOwnRequest(req.auth.id, parseId(req.params.id)) });
});

exports.create = asyncHandler(async (req, res) => {
  const request = await service.createRequest(req.auth.id, req.body);
  res.status(201).json({ message: 'Borrow request submitted. Please wait for approval.', request });
});

exports.cancel = asyncHandler(async (req, res) => {
  const request = await service.cancelRequest(req.auth.id, parseId(req.params.id));
  res.json({ message: 'Request cancelled', request });
});
