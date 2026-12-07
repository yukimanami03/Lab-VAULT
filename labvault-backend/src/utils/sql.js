const AppError = require('./AppError');
const { parseId } = require('./validators');

// Fixed IDs that match the seed data in labvault_schema.sql
const STATUS = Object.freeze({ PENDING: 1, APPROVED: 2, BORROWED: 3, RETURNED: 4, REJECTED: 5, CANCELLED: 6 });
const CONDITION = Object.freeze({ GOOD: 1, FAIR: 2, DAMAGED: 3, UNDER_REPAIR: 4 });
const BORROWABLE_CONDITIONS = [CONDITION.GOOD, CONDITION.FAIR]; // Damaged / Under Repair are locked

// Escape % and _ so a search term is matched literally, then wrap it for LIKE.
function likePattern(text) {
  return `%${String(text).trim().replace(/[\\%_]/g, '\\$&')}%`;
}

// "Overdue" is never stored: a Borrowed request whose due date has passed is overdue.
// Student tabs: Borrowed = not yet due, Overdue = past due.
function statusFilterSql(label) {
  const key = String(label || '').trim().toLowerCase();
  switch (key) {
    case '':
    case 'all':
      return null;
    case 'pending':
      return 'br.status_id = 1';
    case 'approved':
      return 'br.status_id = 2';
    case 'borrowed':
      return 'br.status_id = 3 AND br.due_date >= CURDATE()';
    case 'overdue':
      return 'br.status_id = 3 AND br.due_date < CURDATE()';
    case 'returned':
      return 'br.status_id = 4';
    case 'rejected':
      return 'br.status_id = 5';
    case 'cancelled':
      return 'br.status_id = 6';
    default:
      throw AppError.badRequest(`Unknown status filter: ${label}`);
  }
}

/* ---------- Equipment list query (student catalog + admin inventory) ---------- */

const EQUIPMENT_SELECT = `
  SELECT e.equipment_id, e.asset_code, e.name, e.total_units, e.condition_id, e.image_path, e.is_active,
         ec.condition_name, c.category_id, c.category_name, l.location_name,
         COALESCE(e.image_path, c.default_image_path) AS image_url,
         ea.available_units,
         (SELECT COUNT(*) FROM waitlist w WHERE w.equipment_id = e.equipment_id) AS waitlist_count
  FROM equipment e
  JOIN category c ON c.category_id = e.category_id
  JOIN location l ON l.location_id = e.location_id
  JOIN equipment_condition ec ON ec.condition_id = e.condition_id
  JOIN equipment_availability ea ON ea.equipment_id = e.equipment_id`;

function buildEquipmentFilter({ search, categoryId } = {}) {
  const clauses = ['e.is_active = 1'];
  const params = [];
  if (categoryId !== undefined && categoryId !== '') {
    clauses.push('e.category_id = ?');
    params.push(parseId(categoryId, 'categoryId'));
  }
  const term = typeof search === 'string' ? search.trim() : '';
  if (term) {
    const like = likePattern(term);
    clauses.push(`(e.name LIKE ? OR e.asset_code LIKE ? OR l.location_name LIKE ?
      OR EXISTS (SELECT 1 FROM equipment_spec s WHERE s.equipment_id = e.equipment_id AND s.spec_text LIKE ?))`);
    params.push(like, like, like, like);
  }
  return { where: `WHERE ${clauses.join(' AND ')}`, params };
}

/* ---------- Borrow request list query (student + admin) ---------- */

const REQUEST_COLUMNS = `
  br.request_id, br.student_id, br.equipment_id, br.quantity, br.purpose, br.status_id,
  rs.status_name,
  CASE WHEN br.status_id = 3 AND br.due_date < CURDATE() THEN 'Overdue' ELSE rs.status_name END AS display_status,
  CASE WHEN br.status_id = 3 AND br.due_date < CURDATE() THEN DATEDIFF(CURDATE(), br.due_date) ELSE 0 END AS days_overdue,
  br.requested_at, br.borrow_date, br.due_date, br.reviewed_at, br.borrowed_at, br.returned_at,
  ec.condition_name AS return_condition,
  e.asset_code, e.name AS equipment_name, c.category_name,
  COALESCE(e.image_path, c.default_image_path) AS image_url`;

const REQUEST_FROM = `
  FROM borrow_request br
  JOIN equipment e ON e.equipment_id = br.equipment_id
  JOIN category c ON c.category_id = e.category_id
  JOIN request_status rs ON rs.status_id = br.status_id
  LEFT JOIN equipment_condition ec ON ec.condition_id = br.returned_condition_id`;

const ADMIN_REQUEST_COLUMNS = `,
  s.full_name AS student_name,
  EXISTS (SELECT 1 FROM active_block ab WHERE ab.student_id = br.student_id) AS student_blocked`;

const ADMIN_REQUEST_FROM = `${REQUEST_FROM}
  JOIN student_account s ON s.student_id = br.student_id`;

const STUDENT_REQUEST_SELECT = `SELECT ${REQUEST_COLUMNS} ${REQUEST_FROM}`;
const ADMIN_REQUEST_SELECT = `SELECT ${REQUEST_COLUMNS}${ADMIN_REQUEST_COLUMNS} ${ADMIN_REQUEST_FROM}`;

// Shared by the admin request list and the reports page (status tab + search box).
function buildAdminRequestFilter({ status, search } = {}) {
  const clauses = [];
  const params = [];

  const statusSql = statusFilterSql(status);
  if (statusSql) clauses.push(statusSql);

  const term = typeof search === 'string' ? search.trim() : '';
  if (term) {
    const like = likePattern(term);
    const parts = ['s.student_id LIKE ?', 's.full_name LIKE ?', 'e.name LIKE ?', 'e.asset_code LIKE ?', 'br.purpose LIKE ?'];
    const values = [like, like, like, like, like];
    const refMatch = /^(?:req-)?(\d+)$/i.exec(term); // "REQ-1041" or "1041"
    if (refMatch) {
      parts.unshift('br.request_id = ?');
      values.unshift(Number(refMatch[1]));
    }
    clauses.push(`(${parts.join(' OR ')})`);
    params.push(...values);
  }

  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

module.exports = {
  STATUS,
  CONDITION,
  BORROWABLE_CONDITIONS,
  likePattern,
  statusFilterSql,
  EQUIPMENT_SELECT,
  buildEquipmentFilter,
  REQUEST_FROM,
  ADMIN_REQUEST_FROM,
  STUDENT_REQUEST_SELECT,
  ADMIN_REQUEST_SELECT,
  buildAdminRequestFilter,
};
