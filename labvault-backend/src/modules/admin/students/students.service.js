const { query, withTransaction } = require('../../../config/db');
const AppError = require('../../../utils/AppError');
const { STATUS, likePattern } = require('../../../utils/sql');
const { getPagination, pageMeta } = require('../../../utils/pagination');
const { ACTIONS, logAction } = require('../../../utils/audit');
const { readString, throwIfErrors } = require('../../../utils/validators');

const STUDENT_SELECT = `
  SELECT s.student_id, s.full_name, s.year_level, s.section, s.created_at,
         p.program_code, p.program_name,
         (SELECT COUNT(*) FROM borrow_request br
          WHERE br.student_id = s.student_id
            AND (br.status_id = 2 OR (br.status_id = 3 AND br.due_date >= CURDATE()))) AS active_borrows,
         (SELECT COUNT(*) FROM borrow_request br
          WHERE br.student_id = s.student_id AND br.status_id = 3 AND br.due_date < CURDATE()) AS overdue_count,
         ab.reason AS block_reason, ab.blocked_at
  FROM student_account s
  JOIN program p ON p.program_id = s.program_id
  LEFT JOIN active_block ab ON ab.student_id = s.student_id`;

function mapStudentRow(row) {
  const isBlocked = row.block_reason !== null;
  return {
    studentId: row.student_id,
    fullName: row.full_name,
    program: { code: row.program_code, name: row.program_name },
    yearLevel: row.year_level,
    section: row.section,
    courseLabel: `${row.program_code} - ${row.year_level}${row.section}`,
    activeBorrows: Number(row.active_borrows),
    overdueCount: Number(row.overdue_count),
    hasOverdue: Number(row.overdue_count) > 0,
    accountStatus: isBlocked ? 'Blocked' : 'Active',
    isBlocked,
    blockReason: row.block_reason,
    blockedAt: row.blocked_at,
    registeredAt: row.created_at,
  };
}

async function listStudents(params) {
  const { page, limit, offset } = getPagination(params);
  const clauses = ['s.deleted_at IS NULL'];
  const sqlParams = [];
  const term = typeof params.search === 'string' ? params.search.trim() : '';
  if (term) {
    const like = likePattern(term);
    clauses.push(`(s.student_id LIKE ? OR s.full_name LIKE ? OR p.program_code LIKE ?
      OR CONCAT(p.program_code, ' - ', s.year_level, s.section) LIKE ?)`);
    sqlParams.push(like, like, like, like);
  }
  const where = `WHERE ${clauses.join(' AND ')}`;

  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM student_account s JOIN program p ON p.program_id = s.program_id ${where}`,
    sqlParams
  );
  const rows = await query(`${STUDENT_SELECT} ${where} ORDER BY s.created_at, s.student_id LIMIT ? OFFSET ?`, [...sqlParams, limit, offset]);
  return { items: rows.map(mapStudentRow), pagination: pageMeta(total, { page, limit }) };
}

async function getStudent(studentId) {
  const rows = await query(`${STUDENT_SELECT} WHERE s.student_id = ? AND s.deleted_at IS NULL`, [studentId]);
  if (rows.length === 0) throw AppError.notFound('Student not found');
  return mapStudentRow(rows[0]);
}

// Locks the student row so two admins cannot block / delete the same student at once.
async function lockStudent(conn, studentId) {
  const [rows] = await conn.query(
    'SELECT student_id, full_name FROM student_account WHERE student_id = ? AND deleted_at IS NULL FOR UPDATE',
    [studentId]
  );
  if (rows.length === 0) throw AppError.notFound('Student not found');
  return rows[0];
}

async function blockStudent(adminId, studentId, body) {
  const errors = {};
  let reason = readString(body || {}, 'reason', errors, { label: 'Reason', min: 3, max: 255, optional: true });
  throwIfErrors(errors);

  await withTransaction(async (conn) => {
    await lockStudent(conn, studentId);
    const [existing] = await conn.query('SELECT 1 FROM active_block WHERE student_id = ? LIMIT 1', [studentId]);
    if (existing.length > 0) throw AppError.conflict('This student is already blocked');

    if (!reason) {
      // No reason typed: describe the overdue items, like the Student List shows.
      const [items] = await conn.query(
        `SELECT GROUP_CONCAT(DISTINCT e.name ORDER BY e.name SEPARATOR ', ') AS names
         FROM borrow_request br JOIN equipment e ON e.equipment_id = br.equipment_id
         WHERE br.student_id = ? AND br.status_id = ? AND br.due_date < CURDATE()`,
        [studentId, STATUS.BORROWED]
      );
      reason = items[0].names ? `Unreturned equipment past due date (${items[0].names})` : 'Blocked by the lab custodian';
    }

    await conn.query('INSERT INTO student_block (student_id, reason, blocked_by) VALUES (?, ?, ?)', [studentId, reason.slice(0, 255), adminId]);
    await logAction(conn, { adminId, action: ACTIONS.BLOCK_STUDENT, entityType: 'student_account', entityId: studentId, details: reason });
  });
  return getStudent(studentId);
}

async function unblockStudent(adminId, studentId) {
  await withTransaction(async (conn) => {
    await lockStudent(conn, studentId);
    const [result] = await conn.query(
      'UPDATE student_block SET unblocked_at = NOW(), unblocked_by = ? WHERE student_id = ? AND unblocked_at IS NULL',
      [adminId, studentId]
    );
    if (result.affectedRows === 0) throw AppError.conflict('This student is not blocked');
    await logAction(conn, { adminId, action: ACTIONS.UNBLOCK_STUDENT, entityType: 'student_account', entityId: studentId });
  });
  return getStudent(studentId);
}

// Soft delete: the row stays (deleted_at is set) so borrow history and reports are not lost.
async function deleteStudent(adminId, studentId) {
  await withTransaction(async (conn) => {
    const student = await lockStudent(conn, studentId);

    const [[active]] = await conn.query(
      'SELECT COUNT(*) AS total FROM borrow_request WHERE student_id = ? AND status_id IN (2, 3)',
      [studentId]
    );
    if (Number(active.total) > 0) {
      throw AppError.conflict('This student still has approved or borrowed equipment. Mark it as returned first.');
    }

    await conn.query('UPDATE borrow_request SET status_id = ? WHERE student_id = ? AND status_id = ?', [STATUS.CANCELLED, studentId, STATUS.PENDING]);
    await conn.query('DELETE FROM waitlist WHERE student_id = ?', [studentId]);
    await conn.query('UPDATE student_account SET deleted_at = NOW() WHERE student_id = ?', [studentId]);
    await logAction(conn, {
      adminId, action: ACTIONS.DELETE_STUDENT, entityType: 'student_account', entityId: studentId,
      details: `Removed ${student.full_name} from the roster`,
    });
  });
}

module.exports = { listStudents, getStudent, blockStudent, unblockStudent, deleteStudent };
