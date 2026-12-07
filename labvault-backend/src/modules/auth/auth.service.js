const bcrypt = require('bcryptjs');
const env = require('../../config/env');
const { pool, query } = require('../../config/db');
const AppError = require('../../utils/AppError');
const { signToken } = require('../../middleware/auth');
const {
  STUDENT_ID_PATTERN,
  PERSON_NAME_PATTERN,
  USERNAME_PATTERN,
  readString,
  readInt,
  readPassword,
  readBoolean,
  throwIfErrors,
} = require('../../utils/validators');

// Compared against when the account does not exist, so response time does not reveal valid IDs.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.bcryptRounds);

function mapStudent(row) {
  return {
    role: 'student',
    studentId: row.student_id,
    fullName: row.full_name,
    program: { id: row.program_id, code: row.program_code, name: row.program_name },
    department: row.department_name,
    yearLevel: row.year_level,
    section: row.section,
    courseLabel: `${row.program_code} - ${row.year_level}${row.section}`,
    isBlocked: Boolean(row.block_reason),
    blockReason: row.block_reason || null,
  };
}

async function getStudentProfile(studentId) {
  const rows = await query(
    `SELECT s.student_id, s.full_name, s.year_level, s.section, s.program_id,
            p.program_code, p.program_name, d.department_name, ab.reason AS block_reason
     FROM student_account s
     JOIN program p ON p.program_id = s.program_id
     JOIN department d ON d.department_id = p.department_id
     LEFT JOIN active_block ab ON ab.student_id = s.student_id
     WHERE s.student_id = ? AND s.deleted_at IS NULL
     LIMIT 1`,
    [studentId]
  );
  return rows.length ? mapStudent(rows[0]) : null;
}

async function getAdminProfile(adminId) {
  const rows = await query(
    'SELECT admin_id, username, full_name, position_title FROM admin_account WHERE admin_id = ?',
    [adminId]
  );
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    role: 'admin',
    adminId: row.admin_id,
    username: row.username,
    fullName: row.full_name,
    positionTitle: row.position_title,
  };
}

async function checkStudentId(studentId) {
  const value = typeof studentId === 'string' ? studentId.trim() : '';
  if (!STUDENT_ID_PATTERN.test(value)) return { valid: false, available: false };
  const rows = await query('SELECT 1 FROM student_account WHERE student_id = ? LIMIT 1', [value]);
  return { valid: true, available: rows.length === 0 };
}

async function registerStudent(body) {
  const errors = {};
  const studentId = readString(body, 'studentId', errors, { label: 'Student ID', max: 20 });
  if (studentId && !STUDENT_ID_PATTERN.test(studentId)) {
    errors.studentId = 'Student ID must look like 2023-0001 (year, dash, 4 or 5 digits)';
  }
  const programId = readInt(body, 'programId', errors, { label: 'Program' });
  const yearLevel = readInt(body, 'yearLevel', errors, { label: 'Year level', min: 1, max: 5 });
  const section = readString(body, 'section', errors, { label: 'Section', max: 5 });
  if (section && !/^[A-Za-z0-9]{1,5}$/.test(section)) errors.section = 'Section may only contain letters and numbers';
  const fullName = readString(body, 'fullName', errors, { label: 'Full name', min: 2, max: 100 });
  if (fullName && !PERSON_NAME_PATTERN.test(fullName)) errors.fullName = 'Full name contains invalid characters';
  const password = readPassword(body.password, errors, 'password', 'Password');
  if (password && body.password !== body.confirmPassword) errors.confirmPassword = 'Passwords do not match';
  if (!readBoolean(body.agreedTerms)) errors.agreedTerms = 'You must agree to return equipment on time and in good condition';
  throwIfErrors(errors);

  const programs = await query('SELECT 1 FROM program WHERE program_id = ?', [programId]);
  if (programs.length === 0) throw AppError.badRequest('Please fix the highlighted fields', { programId: 'Program does not exist' });

  // Soft-deleted students keep their row, so their ID stays taken too.
  const existing = await query('SELECT 1 FROM student_account WHERE student_id = ? LIMIT 1', [studentId]);
  if (existing.length > 0) throw AppError.conflict(`Student ID ${studentId} is already registered`);

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  await query(
    `INSERT INTO student_account (student_id, program_id, year_level, section, full_name, password_hash, agreed_terms)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [studentId, programId, yearLevel, section.toUpperCase(), fullName, passwordHash]
  );

  const user = await getStudentProfile(studentId);
  return { token: signToken({ id: studentId, role: 'student' }), user };
}

async function loginStudent(body) {
  const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!studentId || !password) throw AppError.badRequest('Student ID and password are required');

  const rows = await query(
    'SELECT student_id, password_hash FROM student_account WHERE student_id = ? AND deleted_at IS NULL',
    [studentId]
  );
  const matches = await bcrypt.compare(password, rows.length ? rows[0].password_hash : DUMMY_HASH);
  if (rows.length === 0 || !matches) throw AppError.unauthorized('Invalid student ID or password');

  const user = await getStudentProfile(studentId);
  return { token: signToken({ id: studentId, role: 'student' }), user };
}

async function loginAdmin(body) {
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!username || !password) throw AppError.badRequest('Username and password are required');

  const rows = await query(
    'SELECT admin_id, password_hash, is_active FROM admin_account WHERE username = ?',
    [username]
  );
  const matches = await bcrypt.compare(password, rows.length ? rows[0].password_hash : DUMMY_HASH);
  if (rows.length === 0 || !matches || !rows[0].is_active) throw AppError.unauthorized('Invalid username or password');

  const user = await getAdminProfile(rows[0].admin_id);
  return { token: signToken({ id: rows[0].admin_id, role: 'admin' }), user };
}

async function getCurrentUser(auth) {
  const user = auth.role === 'admin' ? await getAdminProfile(auth.id) : await getStudentProfile(auth.id);
  if (!user) throw AppError.unauthorized('This account is no longer available.');
  return user;
}

async function getAuthStatus() {
  const [row] = await query('SELECT COUNT(*) AS total FROM admin_account');
  return {
    adminInitialized: Number(row.total) > 0,
    envPasscodeActive: false,
    databaseMode: 'mysql',
  };
}

async function setupAdmin(body) {
  const errors = {};
  const username = readString(body, 'username', errors, { label: 'Username', min: 3, max: 50 });
  if (username && !USERNAME_PATTERN.test(username)) {
    errors.username = 'Username may only contain letters, numbers, dots, dashes and underscores';
  }
  const fullName = readString(body, 'fullName', errors, { label: 'Full name', min: 2, max: 100 });
  if (fullName && !PERSON_NAME_PATTERN.test(fullName)) errors.fullName = 'Enter a valid full name';
  const positionTitle = readString(body, 'title', errors, { label: 'Position title', min: 2, max: 80 });
  const password = readPassword(body.password, errors, 'password', 'Password');
  throwIfErrors(errors);

  const conn = await pool.getConnection();
  let lockAcquired = false;
  try {
    const [lockRows] = await conn.query("SELECT GET_LOCK('labvault_admin_setup', 5) AS acquired");
    lockAcquired = Number(lockRows[0]?.acquired) === 1;
    if (!lockAcquired) throw AppError.conflict('Admin setup is busy. Please try again.');

    const [admins] = await conn.query('SELECT COUNT(*) AS total FROM admin_account');
    if (Number(admins[0].total) > 0) {
      throw AppError.conflict('An admin account has already been initialized.');
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    const [result] = await conn.query(
      'INSERT INTO admin_account (username, full_name, position_title, password_hash) VALUES (?, ?, ?, ?)',
      [username, fullName, positionTitle, passwordHash]
    );
    const user = await getAdminProfile(result.insertId);
    return { token: signToken({ id: result.insertId, role: 'admin' }), user };
  } finally {
    if (lockAcquired) await conn.query("SELECT RELEASE_LOCK('labvault_admin_setup')");
    conn.release();
  }
}

module.exports = {
  getStudentProfile,
  getAdminProfile,
  checkStudentId,
  registerStudent,
  loginStudent,
  loginAdmin,
  getCurrentUser,
  getAuthStatus,
  setupAdmin,
};
