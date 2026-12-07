const ACTIONS = Object.freeze({
  APPROVE_REQUEST: 'APPROVE_REQUEST',
  REJECT_REQUEST: 'REJECT_REQUEST',
  MARK_BORROWED: 'MARK_BORROWED',
  MARK_RETURNED: 'MARK_RETURNED',
  BLOCK_STUDENT: 'BLOCK_STUDENT',
  UNBLOCK_STUDENT: 'UNBLOCK_STUDENT',
  DELETE_STUDENT: 'DELETE_STUDENT',
  CREATE_EQUIPMENT: 'CREATE_EQUIPMENT',
  EDIT_EQUIPMENT: 'EDIT_EQUIPMENT',
  DELETE_EQUIPMENT: 'DELETE_EQUIPMENT',
  OVERDUE_SCAN: 'OVERDUE_SCAN',
  UPDATE_PROFILE: 'UPDATE_PROFILE',
  CHANGE_PASSWORD: 'CHANGE_PASSWORD',
});

// `conn` is a transaction connection (or the pool). Call it inside the same transaction as the
// change it describes, so the log entry and the change succeed or fail together.
async function logAction(conn, { adminId = null, action, entityType, entityId, details = null }) {
  await conn.query(
    'INSERT INTO audit_log (admin_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)',
    [adminId, action, entityType, String(entityId), details ? String(details).slice(0, 255) : null]
  );
}

module.exports = { ACTIONS, logAction };
