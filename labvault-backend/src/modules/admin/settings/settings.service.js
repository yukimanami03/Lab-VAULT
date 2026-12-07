const bcrypt = require('bcryptjs');
const env = require('../../../config/env');
const { query, withTransaction } = require('../../../config/db');
const AppError = require('../../../utils/AppError');
const { ACTIONS, logAction } = require('../../../utils/audit');
const { getAdminProfile } = require('../../auth/auth.service');
const {
  USERNAME_PATTERN,
  PERSON_NAME_PATTERN,
  readString,
  readPassword,
  throwIfErrors,
} = require('../../../utils/validators');

async function getProfile(adminId) {
  const profile = await getAdminProfile(adminId);
  if (!profile) throw AppError.notFound('Admin account not found');
  return profile;
}

// "Save Custodian Profile": name, position title and login username.
async function updateProfile(adminId, body) {
  const errors = {};
  const fullName = readString(body, 'fullName', errors, { label: 'Custodian full name', min: 2, max: 100 });
  if (fullName && !PERSON_NAME_PATTERN.test(fullName)) errors.fullName = 'Full name contains invalid characters';
  const positionTitle = readString(body, 'positionTitle', errors, { label: 'Role / position title', min: 2, max: 80 });
  const username = readString(body, 'username', errors, { label: 'Username', min: 3, max: 50 });
  if (username && !USERNAME_PATTERN.test(username)) errors.username = 'Username may only contain letters, numbers, dots, dashes and underscores';
  throwIfErrors(errors);

  await withTransaction(async (conn) => {
    try {
      await conn.query(
        'UPDATE admin_account SET full_name = ?, position_title = ?, username = ? WHERE admin_id = ?',
        [fullName, positionTitle, username, adminId]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') throw AppError.badRequest('Please fix the highlighted fields', { username: 'That username is already taken' });
      throw err;
    }
    await logAction(conn, { adminId, action: ACTIONS.UPDATE_PROFILE, entityType: 'admin_account', entityId: adminId, details: 'Updated custodian profile' });
  });
  return getProfile(adminId);
}

// "Update Password": used during custodian handover.
async function changePassword(adminId, body) {
  const errors = {};
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  if (!currentPassword) errors.currentPassword = 'Current password is required';
  const newPassword = readPassword(body.newPassword, errors, 'newPassword', 'New password');
  if (newPassword && body.newPassword !== body.confirmPassword) errors.confirmPassword = 'Passwords do not match';
  if (newPassword && newPassword === currentPassword) errors.newPassword = 'New password must be different from the current password';
  throwIfErrors(errors);

  const rows = await query('SELECT password_hash FROM admin_account WHERE admin_id = ?', [adminId]);
  if (rows.length === 0) throw AppError.notFound('Admin account not found');
  const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
  // 400 (not 401) so the front-end shows a field error instead of logging the admin out
  if (!matches) throw AppError.badRequest('Please fix the highlighted fields', { currentPassword: 'Current password is incorrect' });

  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await withTransaction(async (conn) => {
    await conn.query('UPDATE admin_account SET password_hash = ? WHERE admin_id = ?', [passwordHash, adminId]);
    await logAction(conn, { adminId, action: ACTIONS.CHANGE_PASSWORD, entityType: 'admin_account', entityId: adminId, details: 'Password changed' });
  });
}

module.exports = { getProfile, updateProfile, changePassword };
