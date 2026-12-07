const env = require('../config/env');
const AppError = require('./AppError');

const STUDENT_ID_PATTERN = /^\d{4}-\d{4,5}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,50}$/;
const PERSON_NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}.,'\- ]*$/u;

// Every read* helper trims / converts the value, stores a message in `errors[field]` when it is
// invalid, and returns null in that case. Call throwIfErrors(errors) once at the end.

function readString(body, field, errors, { label = field, min = 1, max = 255, optional = false } = {}) {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') {
    if (!optional) errors[field] = `${label} is required`;
    return null;
  }
  if (typeof raw !== 'string') {
    errors[field] = `${label} must be text`;
    return null;
  }
  const value = raw.trim();
  if (value.length === 0) {
    if (!optional) errors[field] = `${label} is required`;
    return null;
  }
  if (value.length < min) {
    errors[field] = `${label} must be at least ${min} characters`;
    return null;
  }
  if (value.length > max) {
    errors[field] = `${label} must be at most ${max} characters`;
    return null;
  }
  return value;
}

function readInt(body, field, errors, { label = field, min = 1, max = 2147483647, optional = false } = {}) {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') {
    if (!optional) errors[field] = `${label} is required`;
    return null;
  }
  const n = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isInteger(n) || n < min || n > max) {
    errors[field] = `${label} must be a whole number between ${min} and ${max}`;
    return null;
  }
  return n;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function readDate(body, field, errors, { label = field } = {}) {
  const raw = body[field];
  if (raw === undefined || raw === null || raw === '') {
    errors[field] = `${label} is required`;
    return null;
  }
  const value = typeof raw === 'string' ? raw.trim() : raw;
  if (!isValidDateString(value)) {
    errors[field] = `${label} must be a valid date in YYYY-MM-DD format`;
    return null;
  }
  return value;
}

function readPassword(value, errors, field = 'password', label = 'Password') {
  if (typeof value !== 'string' || value.length === 0) {
    errors[field] = `${label} is required`;
  } else if (value.length < env.passwordMinLength) {
    errors[field] = `${label} must be at least ${env.passwordMinLength} characters`;
  } else if (value.length > 72) {
    errors[field] = `${label} must be at most 72 characters`; // bcrypt only uses the first 72 bytes
  }
  return errors[field] ? null : value;
}

function readBoolean(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

function parseId(value, label = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw AppError.badRequest(`Invalid ${label}`);
  return n;
}

function throwIfErrors(errors) {
  if (Object.keys(errors).length > 0) throw AppError.badRequest('Please fix the highlighted fields', errors);
}

module.exports = {
  STUDENT_ID_PATTERN,
  USERNAME_PATTERN,
  PERSON_NAME_PATTERN,
  readString,
  readInt,
  readDate,
  readPassword,
  readBoolean,
  isValidDateString,
  isHttpUrl,
  daysBetween,
  parseId,
  throwIfErrors,
};
