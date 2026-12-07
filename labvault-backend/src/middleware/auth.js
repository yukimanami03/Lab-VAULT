const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function signToken({ id, role }) {
  return jwt.sign({ sub: String(id), role }, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
}

// Reads "Authorization: Bearer <token>", verifies it, and confirms the account still exists
// (so a deleted student or disabled admin loses access immediately). Sets req.auth = { id, role }.
const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw AppError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch {
    throw AppError.unauthorized('Your session has expired. Please log in again.');
  }

  let rows;
  if (payload.role === 'student') {
    rows = await query('SELECT 1 FROM student_account WHERE student_id = ? AND deleted_at IS NULL', [payload.sub]);
  } else if (payload.role === 'admin') {
    rows = await query('SELECT 1 FROM admin_account WHERE admin_id = ? AND is_active = 1', [payload.sub]);
  } else {
    throw AppError.unauthorized();
  }
  if (rows.length === 0) throw AppError.unauthorized('This account is no longer available.');

  req.auth = { id: payload.role === 'admin' ? Number(payload.sub) : payload.sub, role: payload.role };
  next();
});

const onlyRole = (role) => (req, res, next) => {
  if (req.auth && req.auth.role === role) return next();
  return next(AppError.forbidden());
};

// Use these in route files: router.use(requireStudent) or router.use(requireAdmin)
const requireStudent = [authenticate, onlyRole('student')];
const requireAdmin = [authenticate, onlyRole('admin')];

module.exports = { signToken, authenticate, requireStudent, requireAdmin };
