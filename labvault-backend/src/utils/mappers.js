const { BORROWABLE_CONDITIONS } = require('./sql');

// Turn database rows (snake_case) into the JSON the front-end receives (camelCase).

function mapEquipment(row) {
  const availableUnits = Math.max(Number(row.available_units), 0);
  const isLocked = !BORROWABLE_CONDITIONS.includes(row.condition_id);
  return {
    id: row.equipment_id,
    assetCode: row.asset_code,
    name: row.name,
    category: { id: row.category_id, name: row.category_name },
    location: row.location_name,
    condition: { id: row.condition_id, name: row.condition_name },
    totalUnits: row.total_units,
    availableUnits,
    waitlistCount: Number(row.waitlist_count || 0),
    imageUrl: row.image_url,
    isLocked, // Damaged / Under Repair items cannot be borrowed
    canBorrow: !isLocked && availableUnits > 0,
    canJoinWaitlist: isLocked || availableUnits === 0,
    specs: [],
  };
}

function mapRequest(row) {
  const request = {
    id: row.request_id,
    refId: `REQ-${row.request_id}`,
    studentId: row.student_id,
    equipment: {
      id: row.equipment_id,
      assetCode: row.asset_code,
      name: row.equipment_name,
      category: { name: row.category_name },
      imageUrl: row.image_url,
    },
    quantity: row.quantity,
    purpose: row.purpose,
    status: row.display_status, // includes the derived "Overdue"
    storedStatus: row.status_name,
    borrowDate: row.borrow_date,
    dueDate: row.due_date,
    requestedAt: row.requested_at,
    reviewedAt: row.reviewed_at,
    borrowedAt: row.borrowed_at,
    returnedAt: row.returned_at,
    returnCondition: row.return_condition,
    daysOverdue: Number(row.days_overdue || 0),
  };
  if (row.student_name !== undefined) {
    request.studentName = row.student_name;
    request.studentBlocked = Boolean(row.student_blocked);
  }
  return request;
}

module.exports = { mapEquipment, mapRequest };
