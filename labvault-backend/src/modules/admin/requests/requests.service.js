const { query, withTransaction } = require('../../../config/db');
const AppError = require('../../../utils/AppError');
const { STATUS, CONDITION, ADMIN_REQUEST_FROM, ADMIN_REQUEST_SELECT, buildAdminRequestFilter } = require('../../../utils/sql');
const { getPagination, pageMeta } = require('../../../utils/pagination');
const { mapRequest } = require('../../../utils/mappers');
const { getAvailableUnits, isBorrowableCondition } = require('../../../utils/inventory');
const { ACTIONS, logAction } = require('../../../utils/audit');
const { readInt, readString, throwIfErrors } = require('../../../utils/validators');

async function listRequests(params) {
  const { page, limit, offset } = getPagination(params);
  const { where, params: sqlParams } = buildAdminRequestFilter({ status: params.status, search: params.search });

  const [{ total }] = await query(`SELECT COUNT(*) AS total ${ADMIN_REQUEST_FROM} ${where}`, sqlParams);
  const rows = await query(
    `${ADMIN_REQUEST_SELECT} ${where} ORDER BY (br.status_id = 1) DESC, br.request_id DESC LIMIT ? OFFSET ?`,
    [...sqlParams, limit, offset]
  );
  return { items: rows.map(mapRequest), pagination: pageMeta(total, { page, limit }) };
}

async function getRequest(requestId) {
  const rows = await query(`${ADMIN_REQUEST_SELECT} WHERE br.request_id = ?`, [requestId]);
  if (rows.length === 0) throw AppError.notFound('Request not found');
  return mapRequest(rows[0]);
}

// Lock the request row and make sure it is in the expected status.
async function lockRequest(conn, requestId, expectedStatus, actionName) {
  const [rows] = await conn.query(
    'SELECT request_id, student_id, equipment_id, quantity, status_id FROM borrow_request WHERE request_id = ? FOR UPDATE',
    [requestId]
  );
  if (rows.length === 0) throw AppError.notFound('Request not found');
  if (rows[0].status_id !== expectedStatus) {
    throw AppError.conflict(`Cannot ${actionName}: the request is not in the required status`);
  }
  return rows[0];
}

async function approve(adminId, requestId) {
  await withTransaction(async (conn) => {
    const request = await lockRequest(conn, requestId, STATUS.PENDING, 'approve');

    const [blocks] = await conn.query('SELECT reason FROM active_block WHERE student_id = ? LIMIT 1', [request.student_id]);
    if (blocks.length > 0) throw AppError.conflict(`Student ${request.student_id} is blocked: ${blocks[0].reason}`);

    // Lock the equipment row, then check stock again (it may have changed since the request was made).
    const [equipment] = await conn.query(
      'SELECT equipment_id, name, condition_id, is_active FROM equipment WHERE equipment_id = ? FOR UPDATE',
      [request.equipment_id]
    );
    if (equipment.length === 0 || !equipment[0].is_active) throw AppError.conflict('This equipment is no longer in the catalog');
    if (!isBorrowableCondition(equipment[0].condition_id)) {
      throw AppError.conflict(`${equipment[0].name} is locked from borrowing (damaged or under repair)`);
    }
    const available = await getAvailableUnits(conn, request.equipment_id);
    if (request.quantity > available) {
      throw AppError.conflict(`Not enough stock: ${request.quantity} requested, only ${available} available`);
    }

    await conn.query(
      'UPDATE borrow_request SET status_id = ?, reviewed_by = ?, reviewed_at = NOW() WHERE request_id = ?',
      [STATUS.APPROVED, adminId, requestId]
    );
    await logAction(conn, {
      adminId, action: ACTIONS.APPROVE_REQUEST, entityType: 'borrow_request', entityId: requestId,
      details: `Approved ${request.quantity} x ${equipment[0].name} for ${request.student_id}`,
    });
  });
  return getRequest(requestId);
}

async function reject(adminId, requestId, body) {
  const errors = {};
  const reason = readString(body || {}, 'reason', errors, { label: 'Reason', max: 200, optional: true });
  throwIfErrors(errors);

  await withTransaction(async (conn) => {
    await lockRequest(conn, requestId, STATUS.PENDING, 'reject');
    await conn.query(
      'UPDATE borrow_request SET status_id = ?, reviewed_by = ?, reviewed_at = NOW() WHERE request_id = ?',
      [STATUS.REJECTED, adminId, requestId]
    );
    await logAction(conn, {
      adminId, action: ACTIONS.REJECT_REQUEST, entityType: 'borrow_request', entityId: requestId,
      details: reason ? `Rejected: ${reason}` : 'Rejected',
    });
  });
  return getRequest(requestId);
}

async function markBorrowed(adminId, requestId) {
  await withTransaction(async (conn) => {
    await lockRequest(conn, requestId, STATUS.APPROVED, 'mark as borrowed');
    await conn.query('UPDATE borrow_request SET status_id = ?, borrowed_at = NOW() WHERE request_id = ?', [STATUS.BORROWED, requestId]);
    await logAction(conn, { adminId, action: ACTIONS.MARK_BORROWED, entityType: 'borrow_request', entityId: requestId });
  });
  return getRequest(requestId);
}

// When equipment comes back in Good condition, tell the first students waiting for it.
async function notifyWaitlist(conn, equipmentId) {
  const [equipment] = await conn.query('SELECT condition_id FROM equipment WHERE equipment_id = ?', [equipmentId]);
  if (equipment.length === 0 || !isBorrowableCondition(equipment[0].condition_id)) return 0;
  const available = await getAvailableUnits(conn, equipmentId);
  if (available <= 0) return 0;
  const [result] = await conn.query(
    `UPDATE waitlist SET notified_at = NOW()
     WHERE equipment_id = ? AND notified_at IS NULL
     ORDER BY joined_at, waitlist_id
     LIMIT ?`,
    [equipmentId, available]
  );
  return result.affectedRows;
}

async function markReturned(adminId, requestId, body) {
  const errors = {};
  const conditionId = readInt(body || {}, 'conditionId', errors, { label: 'Return condition', min: 1, max: 4 });
  const adminNote = readString(body || {}, 'adminNote', errors, { label: 'Inspection note', max: 255, optional: true });
  throwIfErrors(errors);

  const notified = await withTransaction(async (conn) => {
    const request = await lockRequest(conn, requestId, STATUS.BORROWED, 'mark as returned');
    const [conditions] = await conn.query('SELECT condition_name FROM equipment_condition WHERE condition_id = ?', [conditionId]);
    if (conditions.length === 0) throw AppError.badRequest('Please fix the highlighted fields', { conditionId: 'Unknown condition' });

    await conn.query(
      'UPDATE borrow_request SET status_id = ?, returned_at = NOW(), returned_condition_id = ? WHERE request_id = ?',
      [STATUS.RETURNED, conditionId, requestId]
    );
    const count = conditionId === CONDITION.GOOD ? await notifyWaitlist(conn, request.equipment_id) : 0;
    await logAction(conn, {
      adminId, action: ACTIONS.MARK_RETURNED, entityType: 'borrow_request', entityId: requestId,
      details: `Returned in ${conditions[0].condition_name} condition${adminNote ? `: ${adminNote}` : ''}`,
    });
    return count;
  });
  return { request: await getRequest(requestId), notifiedStudents: notified };
}

module.exports = { listRequests, getRequest, approve, reject, markBorrowed, markReturned };
