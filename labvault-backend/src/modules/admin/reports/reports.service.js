const { query } = require('../../../config/db');
const { ADMIN_REQUEST_FROM, ADMIN_REQUEST_SELECT, buildAdminRequestFilter } = require('../../../utils/sql');
const { getPagination, pageMeta } = require('../../../utils/pagination');
const { mapRequest } = require('../../../utils/mappers');

const EXPORT_LIMIT = 50000;

// Numbers for the four boxes at the top of Reports & History.
async function getSummary() {
  const [row] = await query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(status_id IN (2, 3, 4)), 0) AS approved_ever,
            COALESCE(SUM(status_id = 5), 0) AS rejected,
            COALESCE(SUM(status_id = 4), 0) AS returned,
            COALESCE(SUM(status_id = 3 AND due_date < CURDATE()), 0) AS overdue_now,
            COALESCE(SUM(status_id = 4 AND DATE(returned_at) > due_date), 0) AS returned_late
     FROM borrow_request`
  );
  const approved = Number(row.approved_ever);
  const decided = approved + Number(row.rejected); // requests an admin has answered
  return {
    totalTransactions: Number(row.total),
    approvalRatePercent: decided > 0 ? Math.round((approved / decided) * 100) : 0,
    returnedItems: Number(row.returned),
    overdueIncidents: Number(row.overdue_now) + Number(row.returned_late), // still overdue + returned late
  };
}

async function listTransactions(params) {
  const { page, limit, offset } = getPagination(params);
  const { where, params: sqlParams } = buildAdminRequestFilter({ status: params.status, search: params.search });

  const [{ total }] = await query(`SELECT COUNT(*) AS total ${ADMIN_REQUEST_FROM} ${where}`, sqlParams);
  const rows = await query(
    `${ADMIN_REQUEST_SELECT} ${where} ORDER BY br.request_id DESC LIMIT ? OFFSET ?`,
    [...sqlParams, limit, offset]
  );
  return { items: rows.map(mapRequest), pagination: pageMeta(total, { page, limit }) };
}

// Same filters as the table, but no paging: used for the CSV download.
async function listForExport(params) {
  const { where, params: sqlParams } = buildAdminRequestFilter({ status: params.status, search: params.search });
  const rows = await query(`${ADMIN_REQUEST_SELECT} ${where} ORDER BY br.request_id DESC LIMIT ?`, [...sqlParams, EXPORT_LIMIT]);
  return rows.map(mapRequest);
}

// One cell. Quotes values that need it, and defuses spreadsheet formulas (a cell starting with = + - @).
function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function buildCsv(requests) {
  const header = ['Ref ID', 'Student ID', 'Student', 'Asset Code', 'Equipment', 'Qty', 'Purpose', 'Borrow Date', 'Due Date', 'Return Condition', 'Status'];
  const lines = requests.map((r) => [
    r.refId, r.studentId, r.studentName, r.equipment.assetCode, r.equipment.name, r.quantity,
    r.purpose, r.borrowDate, r.dueDate, r.returnCondition, r.status,
  ].map(csvCell).join(','));
  return `\uFEFF${[header.map(csvCell).join(','), ...lines].join('\r\n')}\r\n`; // BOM so Excel reads UTF-8
}

async function exportCsv(params) {
  return buildCsv(await listForExport(params));
}

module.exports = { getSummary, listTransactions, exportCsv, csvCell, buildCsv };
