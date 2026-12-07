const { query, withTransaction } = require('../../../config/db');
const { ADMIN_REQUEST_SELECT } = require('../../../utils/sql');
const { mapRequest } = require('../../../utils/mappers');
const { readBoolean } = require('../../../utils/validators');
const { ACTIONS, logAction } = require('../../../utils/audit');

async function listOverdue() {
  const rows = await query(
    `${ADMIN_REQUEST_SELECT} WHERE br.status_id = 3 AND br.due_date < CURDATE() ORDER BY br.due_date, br.request_id`
  );
  return rows.map(mapRequest);
}

// "Run Overdue Scan": finds everything past due (always computed live) and, when autoBlock is
// true, blocks each student who has overdue equipment and is not already blocked.
async function runScan(adminId, body) {
  const autoBlock = readBoolean((body || {}).autoBlock);

  return withTransaction(async (conn) => {
    const [students] = await conn.query(
      `SELECT br.student_id, COUNT(*) AS overdue_requests,
              GROUP_CONCAT(DISTINCT e.name ORDER BY e.name SEPARATOR ', ') AS items
       FROM borrow_request br
       JOIN equipment e ON e.equipment_id = br.equipment_id
       JOIN student_account s ON s.student_id = br.student_id AND s.deleted_at IS NULL
       WHERE br.status_id = 3 AND br.due_date < CURDATE()
       GROUP BY br.student_id`
    );

    const newlyBlocked = [];
    if (autoBlock) {
      for (const student of students) {
        const [existing] = await conn.query('SELECT 1 FROM active_block WHERE student_id = ? LIMIT 1', [student.student_id]);
        if (existing.length > 0) continue;
        await conn.query(
          'INSERT INTO student_block (student_id, reason, blocked_by) VALUES (?, ?, ?)',
          [student.student_id, `Unreturned equipment past due date (${student.items})`.slice(0, 255), adminId]
        );
        newlyBlocked.push(student.student_id);
      }
    }

    const overdueRequests = students.reduce((sum, row) => sum + Number(row.overdue_requests), 0);
    await logAction(conn, {
      adminId, action: ACTIONS.OVERDUE_SCAN, entityType: 'borrow_request', entityId: 'scan',
      details: `${overdueRequests} overdue request(s), ${students.length} student(s)${autoBlock ? `, ${newlyBlocked.length} newly blocked` : ''}`,
    });

    return {
      overdueRequests,
      studentsAffected: students.length,
      autoBlock,
      newlyBlocked,
    };
  });
}

module.exports = { listOverdue, runScan };
