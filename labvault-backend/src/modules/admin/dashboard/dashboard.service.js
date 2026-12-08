const { query } = require('../../../config/db');
const { ADMIN_REQUEST_SELECT } = require('../../../utils/sql');
const { mapRequest } = require('../../../utils/mappers');

const percent = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

async function getDashboard() {
  const [
    [totals],
    [borrowed],
    [counts],
    categoryStock,
    conditionStatus,
    waitlistDemand,
    waitlistEntries,
    pendingRows,
    overdueRows,
  ] = await Promise.all([
    // Total / available units (items locked as Damaged or Under Repair are not "available")
    query(
      `SELECT COUNT(*) AS models,
              COALESCE(SUM(e.total_units), 0) AS total_units,
              COALESCE(SUM(CASE WHEN e.condition_id IN (1, 2) THEN GREATEST(ea.available_units, 0) ELSE 0 END), 0) AS available_units
       FROM equipment e
       JOIN equipment_availability ea ON ea.equipment_id = e.equipment_id
       WHERE e.is_active = 1`
    ),
    // Units currently checked out (overdue ones are still checked out)
    query('SELECT COALESCE(SUM(quantity), 0) AS borrowed_units FROM borrow_request WHERE status_id = 3'),
    query(
      `SELECT COALESCE(SUM(status_id = 1), 0) AS pending,
              COALESCE(SUM(status_id = 3 AND due_date < CURDATE()), 0) AS overdue
       FROM borrow_request`
    ),
    query(
      `SELECT c.category_id, c.category_name,
              COALESCE(SUM(e.total_units), 0) AS total_units,
              COALESCE(SUM(GREATEST(ea.available_units, 0)), 0) AS available_units
       FROM category c
       LEFT JOIN equipment e ON e.category_id = c.category_id AND e.is_active = 1
       LEFT JOIN equipment_availability ea ON ea.equipment_id = e.equipment_id
       GROUP BY c.category_id, c.category_name
       ORDER BY c.category_name`
    ),
    query(
      `SELECT ec.condition_id, ec.condition_name, COUNT(e.equipment_id) AS items
       FROM equipment_condition ec
       LEFT JOIN equipment e ON e.condition_id = ec.condition_id AND e.is_active = 1
       GROUP BY ec.condition_id, ec.condition_name
       ORDER BY ec.condition_id`
    ),
    query(
      `SELECT e.equipment_id, e.name AS equipment_name, COUNT(*) AS waiting,
              GROUP_CONCAT(w.student_id ORDER BY w.joined_at, w.waitlist_id SEPARATOR ', ') AS student_ids
       FROM waitlist w
       JOIN equipment e ON e.equipment_id = w.equipment_id
       GROUP BY e.equipment_id, e.name
       ORDER BY waiting DESC, e.name
       LIMIT 5`
    ),
    query(
      `SELECT w.waitlist_id, w.equipment_id, e.name AS equipment_name,
              w.student_id, s.full_name AS student_name, w.joined_at, w.notified_at
       FROM waitlist w
       JOIN equipment e ON e.equipment_id = w.equipment_id
       JOIN student_account s ON s.student_id = w.student_id
       ORDER BY e.name, w.joined_at, w.waitlist_id`
    ),
    query(`${ADMIN_REQUEST_SELECT} WHERE br.status_id = 1 ORDER BY br.requested_at, br.request_id LIMIT 5`),
    query(`${ADMIN_REQUEST_SELECT} WHERE br.status_id = 3 AND br.due_date < CURDATE() ORDER BY br.due_date, br.request_id LIMIT 5`),
  ]);

  const totalUnits = Number(totals.total_units);
  const availableUnits = Number(totals.available_units);
  const borrowedUnits = Number(borrowed.borrowed_units);
  const otherUnits = Math.max(totalUnits - availableUnits - borrowedUnits, 0); // reserved, locked, etc.

  return {
    utilizationPercent: percent(borrowedUnits, totalUnits),
    stats: {
      totalUnits,
      catalogModels: Number(totals.models),
      availableUnits,
      borrowedUnits,
      pendingRequests: Number(counts.pending),
      overdueRequests: Number(counts.overdue),
    },
    fleetBreakdown: {
      available: availableUnits,
      borrowed: borrowedUnits,
      other: otherUnits,
      readyPercent: percent(availableUnits, totalUnits),
    },
    stockByCategory: categoryStock.map((row) => ({
      categoryId: row.category_id,
      category: row.category_name,
      availableUnits: Number(row.available_units),
      totalUnits: Number(row.total_units),
    })),
    conditionStatus: conditionStatus.map((row) => ({
      conditionId: row.condition_id,
      condition: row.condition_name,
      items: Number(row.items),
    })),
    waitlistDemand: waitlistDemand.map((row) => ({
      equipmentId: row.equipment_id,
      equipmentName: row.equipment_name,
      waiting: Number(row.waiting),
      studentIds: row.student_ids ? row.student_ids.split(', ') : [],
    })),
    waitlistEntries: waitlistEntries.map((row) => ({
      id: row.waitlist_id,
      equipmentId: row.equipment_id,
      equipmentName: row.equipment_name,
      studentId: row.student_id,
      studentName: row.student_name,
      joinedAt: row.joined_at,
      notifiedAt: row.notified_at,
    })),
    pendingRequests: pendingRows.map(mapRequest),
    overdueAlerts: overdueRows.map(mapRequest),
  };
}

module.exports = { getDashboard };
