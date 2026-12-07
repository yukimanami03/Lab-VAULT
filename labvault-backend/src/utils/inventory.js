const { BORROWABLE_CONDITIONS } = require('./sql');

// Units that can still be handed out: total minus units held by Approved / Borrowed requests.
// Pass a transaction connection (and lock the equipment row first) when checking before a write.
async function getAvailableUnits(conn, equipmentId) {
  const [rows] = await conn.query(
    `SELECT e.total_units - COALESCE((
        SELECT SUM(br.quantity) FROM borrow_request br
        WHERE br.equipment_id = e.equipment_id AND br.status_id IN (2, 3)
      ), 0) AS available_units
     FROM equipment e
     WHERE e.equipment_id = ?`,
    [equipmentId]
  );
  return rows.length ? Math.max(Number(rows[0].available_units), 0) : 0;
}

const isBorrowableCondition = (conditionId) => BORROWABLE_CONDITIONS.includes(Number(conditionId));

module.exports = { getAvailableUnits, isBorrowableCondition };
