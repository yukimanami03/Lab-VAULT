const asyncHandler = require('../../utils/asyncHandler');
const service = require('./lookups.service');

exports.programs = asyncHandler(async (req, res) => res.json({ items: await service.listPrograms() }));
exports.categories = asyncHandler(async (req, res) => res.json({ items: await service.listCategories() }));
exports.conditions = asyncHandler(async (req, res) => res.json({ items: await service.listConditions() }));
exports.locations = asyncHandler(async (req, res) => res.json({ items: await service.listLocations() }));
exports.statuses = asyncHandler(async (req, res) => res.json({ items: await service.listStatuses() }));
