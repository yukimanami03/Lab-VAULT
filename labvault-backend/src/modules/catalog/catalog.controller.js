const asyncHandler = require('../../utils/asyncHandler');
const { parseId } = require('../../utils/validators');
const service = require('./catalog.service');

exports.list = asyncHandler(async (req, res) => {
  res.json(await service.listCatalog(req.query));
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ item: await service.getCatalogItem(parseId(req.params.id)) });
});
