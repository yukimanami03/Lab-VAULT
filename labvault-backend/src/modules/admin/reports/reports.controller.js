const asyncHandler = require('../../../utils/asyncHandler');
const service = require('./reports.service');

exports.summary = asyncHandler(async (req, res) => {
  res.json(await service.getSummary());
});

exports.transactions = asyncHandler(async (req, res) => {
  res.json(await service.listTransactions(req.query));
});

exports.exportCsv = asyncHandler(async (req, res) => {
  const csv = await service.exportCsv(req.query);
  const today = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="labvault-transactions-${today}.csv"`);
  res.send(csv);
});
