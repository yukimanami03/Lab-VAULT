const { query } = require('../../config/db');
const { listOwnRequests } = require('../requests/requests.service');

// Borrow History page: the three stat boxes + the full list of the student's requests.
async function getHistory(studentId, params) {
  const [stats] = await query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(status_id = 4), 0) AS returned,
            COALESCE(SUM(status_id = 5 OR (status_id = 3 AND due_date < CURDATE())), 0) AS overdue_or_rejected
     FROM borrow_request WHERE student_id = ?`,
    [studentId]
  );
  const list = await listOwnRequests(studentId, params);
  return {
    stats: {
      totalTransactions: Number(stats.total),
      returnedOnRecord: Number(stats.returned),
      overdueOrRejected: Number(stats.overdue_or_rejected),
    },
    ...list,
  };
}

module.exports = { getHistory };
