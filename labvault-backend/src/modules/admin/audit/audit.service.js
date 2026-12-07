const { query } = require('../../../config/db');
const { getPagination, pageMeta } = require('../../../utils/pagination');
const { parseId } = require('../../../utils/validators');

async function listAuditLog(params) {
  const { page, limit, offset } = getPagination(params, { defaultLimit: 20 });
  const clauses = [];
  const sqlParams = [];
  if (params.action) {
    clauses.push('l.action = ?');
    sqlParams.push(String(params.action).toUpperCase());
  }
  if (params.entityType) {
    clauses.push('l.entity_type = ?');
    sqlParams.push(String(params.entityType));
  }
  if (params.adminId) {
    clauses.push('l.admin_id = ?');
    sqlParams.push(parseId(params.adminId, 'adminId'));
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM audit_log l ${where}`, sqlParams);
  const rows = await query(
    `SELECT l.log_id, l.admin_id, a.username, a.full_name, l.action, l.entity_type, l.entity_id, l.details, l.created_at
     FROM audit_log l
     LEFT JOIN admin_account a ON a.admin_id = l.admin_id
     ${where}
     ORDER BY l.log_id DESC
     LIMIT ? OFFSET ?`,
    [...sqlParams, limit, offset]
  );
  return {
    items: rows.map((row) => ({
      id: row.log_id,
      admin: row.admin_id ? { id: row.admin_id, username: row.username, fullName: row.full_name } : null, // null = system action
      action: row.action,
      entityType: row.entity_type,
      entityId: row.entity_id,
      details: row.details,
      createdAt: row.created_at,
    })),
    pagination: pageMeta(total, { page, limit }),
  };
}

module.exports = { listAuditLog };
