const { query, withTransaction } = require('../../config/db');
const AppError = require('../../utils/AppError');
const { getAvailableUnits, isBorrowableCondition } = require('../../utils/inventory');

async function listOwnWaitlist(studentId) {
  const rows = await query(
    `SELECT w.waitlist_id, w.equipment_id, e.asset_code, e.name AS equipment_name, w.joined_at, w.notified_at,
            (SELECT COUNT(*) FROM waitlist w2
             WHERE w2.equipment_id = w.equipment_id
               AND (w2.joined_at < w.joined_at OR (w2.joined_at = w.joined_at AND w2.waitlist_id <= w.waitlist_id))
            ) AS queue_position
     FROM waitlist w
     JOIN equipment e ON e.equipment_id = w.equipment_id
     WHERE w.student_id = ?
     ORDER BY w.joined_at, w.waitlist_id`,
    [studentId]
  );
  return rows.map((row) => ({
    id: row.waitlist_id,
    equipment: { id: row.equipment_id, assetCode: row.asset_code, name: row.equipment_name },
    joinedAt: row.joined_at,
    position: Number(row.queue_position),
    notifiedAt: row.notified_at,
    isAvailableNow: row.notified_at !== null, // set when the item is returned in Good condition
  }));
}

async function joinWaitlist(studentId, equipmentId) {
  await withTransaction(async (conn) => {
    const [blocks] = await conn.query('SELECT reason FROM active_block WHERE student_id = ? LIMIT 1', [studentId]);
    if (blocks.length > 0) throw AppError.forbidden(`Your account is blocked (${blocks[0].reason}). Please see the lab custodian.`);

    const [equipment] = await conn.query(
      'SELECT equipment_id, name, condition_id, is_active FROM equipment WHERE equipment_id = ? FOR UPDATE',
      [equipmentId]
    );
    if (equipment.length === 0 || !equipment[0].is_active) throw AppError.notFound('Equipment not found');

    const available = await getAvailableUnits(conn, equipmentId);
    if (available > 0 && isBorrowableCondition(equipment[0].condition_id)) {
      throw AppError.conflict('Stock is available right now. Please submit a borrow request instead.');
    }

    try {
      await conn.query('INSERT INTO waitlist (student_id, equipment_id) VALUES (?, ?)', [studentId, equipmentId]);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') throw AppError.conflict('You are already on the waitlist for this equipment');
      throw err;
    }
  });
  return listOwnWaitlist(studentId);
}

async function leaveWaitlist(studentId, equipmentId) {
  const result = await query('DELETE FROM waitlist WHERE student_id = ? AND equipment_id = ?', [studentId, equipmentId]);
  if (result.affectedRows === 0) throw AppError.notFound('You are not on the waitlist for this equipment');
  return listOwnWaitlist(studentId);
}

module.exports = { listOwnWaitlist, joinWaitlist, leaveWaitlist };
