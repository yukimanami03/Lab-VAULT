const env = require('../../config/env');
const { query, withTransaction } = require('../../config/db');
const AppError = require('../../utils/AppError');
const { STATUS, REQUEST_FROM, STUDENT_REQUEST_SELECT, statusFilterSql } = require('../../utils/sql');
const { getPagination, pageMeta } = require('../../utils/pagination');
const { mapRequest } = require('../../utils/mappers');
const { getAvailableUnits, isBorrowableCondition } = require('../../utils/inventory');
const { readInt, readString, readDate, daysBetween, throwIfErrors } = require('../../utils/validators');

async function listOwnRequests(studentId, params) {
  const { page, limit, offset } = getPagination(params);
  const clauses = ['br.student_id = ?'];
  const sqlParams = [studentId];
  const statusSql = statusFilterSql(params.status);
  if (statusSql) clauses.push(statusSql);
  const where = `WHERE ${clauses.join(' AND ')}`;

  const [{ total }] = await query(`SELECT COUNT(*) AS total ${REQUEST_FROM} ${where}`, sqlParams);
  const rows = await query(
    `${STUDENT_REQUEST_SELECT} ${where} ORDER BY br.request_id DESC LIMIT ? OFFSET ?`,
    [...sqlParams, limit, offset]
  );
  return { items: rows.map(mapRequest), pagination: pageMeta(total, { page, limit }) };
}

async function getOwnRequest(studentId, requestId) {
  const rows = await query(`${STUDENT_REQUEST_SELECT} WHERE br.request_id = ? AND br.student_id = ?`, [requestId, studentId]);
  if (rows.length === 0) throw AppError.notFound('Request not found');
  return mapRequest(rows[0]);
}

// Counts for the three boxes at the top of the student portal.
async function getSummary(studentId) {
  const [row] = await query(
    `SELECT COALESCE(SUM(status_id = 1), 0) AS pending,
            COALESCE(SUM(status_id = 2 OR (status_id = 3 AND due_date >= CURDATE())), 0) AS active,
            COALESCE(SUM(status_id = 3 AND due_date < CURDATE()), 0) AS overdue
     FROM borrow_request WHERE student_id = ?`,
    [studentId]
  );
  return { pending: Number(row.pending), active: Number(row.active), overdue: Number(row.overdue) };
}

// One request = one equipment type + a quantity (e.g. 5 HDMI cables).
async function createRequest(studentId, body) {
  const errors = {};
  const equipmentId = readInt(body, 'equipmentId', errors, { label: 'Equipment' });
  const quantity = readInt(body, 'quantity', errors, { label: 'Quantity', min: 1, max: 1000 });
  const borrowDate = readDate(body, 'borrowDate', errors, { label: 'Borrow date' });
  const dueDate = readDate(body, 'dueDate', errors, { label: 'Due date' });
  const purpose = readString(body, 'purpose', errors, { label: 'Purpose', min: 3, max: 255 });
  throwIfErrors(errors);

  const requestId = await withTransaction(async (conn) => {
    const [blocks] = await conn.query('SELECT reason FROM active_block WHERE student_id = ? LIMIT 1', [studentId]);
    if (blocks.length > 0) {
      throw AppError.forbidden(`Your account is blocked (${blocks[0].reason}). Please see the lab custodian.`);
    }

    const [[{ today }]] = await conn.query('SELECT CURDATE() AS today');
    const dateErrors = {};
    if (borrowDate < today) dateErrors.borrowDate = 'Borrow date cannot be in the past';
    if (dueDate < borrowDate) dateErrors.dueDate = 'Due date cannot be before the borrow date';
    else if (daysBetween(borrowDate, dueDate) > env.maxBorrowDays) {
      dateErrors.dueDate = `Equipment can be borrowed for at most ${env.maxBorrowDays} days`;
    }
    throwIfErrors(dateErrors);

    // Lock the equipment row so two requests cannot both take the last unit.
    const [equipment] = await conn.query(
      'SELECT equipment_id, name, condition_id, is_active FROM equipment WHERE equipment_id = ? FOR UPDATE',
      [equipmentId]
    );
    if (equipment.length === 0 || !equipment[0].is_active) throw AppError.notFound('Equipment not found');
    if (!isBorrowableCondition(equipment[0].condition_id)) {
      throw AppError.conflict(`${equipment[0].name} is currently locked from borrowing (damaged or under repair)`);
    }
    const available = await getAvailableUnits(conn, equipmentId);
    if (quantity > available) {
      throw AppError.conflict(
        available === 0
          ? `${equipment[0].name} is out of stock. You can join the waitlist instead.`
          : `Only ${available} unit(s) of ${equipment[0].name} are available`
      );
    }

    const [result] = await conn.query(
      `INSERT INTO borrow_request (student_id, equipment_id, quantity, purpose, status_id, borrow_date, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [studentId, equipmentId, quantity, purpose, STATUS.PENDING, borrowDate, dueDate]
    );
    // A student who was waiting for this item no longer needs the waitlist spot.
    await conn.query('DELETE FROM waitlist WHERE student_id = ? AND equipment_id = ?', [studentId, equipmentId]);
    return result.insertId;
  });

  return getOwnRequest(studentId, requestId);
}

async function cancelRequest(studentId, requestId) {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query(
      'SELECT status_id FROM borrow_request WHERE request_id = ? AND student_id = ? FOR UPDATE',
      [requestId, studentId]
    );
    if (rows.length === 0) throw AppError.notFound('Request not found');
    if (rows[0].status_id !== STATUS.PENDING) throw AppError.conflict('Only pending requests can be cancelled');
    await conn.query('UPDATE borrow_request SET status_id = ? WHERE request_id = ?', [STATUS.CANCELLED, requestId]);
  });
  return getOwnRequest(studentId, requestId);
}

module.exports = { listOwnRequests, getOwnRequest, getSummary, createRequest, cancelRequest };
