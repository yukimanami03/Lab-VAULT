export interface ValidationResult {
  valid: boolean;
  message?: string;
}

const DUMMY_WORDS = new Set([
  'test',
  'testing',
  'asdf',
  'qwerty',
  'zxcv',
  'sample',
  'dummy',
  'fake',
  'none',
  'null',
  'na',
  'n/a',
  'abc',
  'abcd',
  'xyz',
  'xxx',
  'aaa',
  'admin123',
  'password',
  'user',
  'student',
]);

function hasDummyToken(value: string): boolean {
  const tokens = value
    .toLowerCase()
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;
  return tokens.every((t) => DUMMY_WORDS.has(t) || /^(.)\1{2,}$/.test(t));
}

export function validatePassword(password: string): ValidationResult {
  if (!password || password.trim().length === 0) {
    return { valid: false, message: 'Password cannot be empty or spaces only.' };
  }
  if (/\s/.test(password)) {
    return { valid: false, message: 'Password must not contain spaces.' };
  }
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { valid: false, message: 'Password must include both letters and numbers.' };
  }
  if (/(.)\1{4,}/.test(password) || DUMMY_WORDS.has(password.toLowerCase())) {
    return { valid: false, message: 'Please choose a stronger, non-trivial password.' };
  }
  return { valid: true };
}

export function validateStudentId(studentId: string): ValidationResult {
  const clean = studentId.trim();
  if (!clean) {
    return { valid: false, message: 'Student ID cannot be blank or spaces only.' };
  }
  if (/\s/.test(clean)) {
    return { valid: false, message: 'Student ID must not contain spaces.' };
  }
  if (!/^\d{4}-(?!0{4,5}$)\d{4,5}$/.test(clean)) {
    return {
      valid: false,
      message: 'Enter a valid WMSU Student ID format (e.g., 2025-00101).',
    };
  }
  return { valid: true };
}

export function validateFullName(fullName: string, label = 'Full Name'): ValidationResult {
  const clean = fullName.trim().replace(/\s+/g, ' ');
  if (!clean) {
    return { valid: false, message: `${label} cannot be empty or spaces only.` };
  }
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]{2,98}[A-Za-zÀ-ÖØ-öø-ÿ.]$/.test(clean)) {
    return {
      valid: false,
      message: `${label} must contain valid letters only (no numbers or random symbols).`,
    };
  }
  const words = clean.split(' ').filter(Boolean);
  if (words.length < 2) {
    return {
      valid: false,
      message: `Please enter your complete ${label.toLowerCase()} (First and Last name).`,
    };
  }
  const substantialWords = words.filter((w) => w.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '').length >= 2);
  if (substantialWords.length < 2) {
    return {
      valid: false,
      message: `Please enter a real ${label.toLowerCase()} (at least 2 full name parts).`,
    };
  }
  if (hasDummyToken(clean)) {
    return {
      valid: false,
      message: `Please enter an authentic ${label.toLowerCase()}, not placeholder text.`,
    };
  }
  return { valid: true };
}

export function validateCourseYear(courseYear: string): ValidationResult {
  const clean = courseYear.trim().replace(/\s+/g, ' ');
  if (!clean) {
    return { valid: false, message: 'Course & Year cannot be empty or spaces only.' };
  }
  if (clean.length < 4 || clean.length > 80) {
    return { valid: false, message: 'Enter a valid Course & Year (e.g., BSCS - 2A).' };
  }
  if (!/^(?=.*[A-Za-z]{2,})(?=.*[1-5])[A-Za-z0-9 .\-/]+$/.test(clean) || hasDummyToken(clean)) {
    return {
      valid: false,
      message: 'Course & Year must include your program and year level 1–5 (e.g., BSCS - 2A).',
    };
  }
  return { valid: true };
}

export function validateUsername(username: string): ValidationResult {
  const clean = username.trim().toLowerCase();
  if (!clean) {
    return { valid: false, message: 'Custodian handle cannot be empty or spaces only.' };
  }
  if (/\s/.test(username.trim())) {
    return { valid: false, message: 'Custodian handle must not contain spaces.' };
  }
  if (!/^[a-z][a-z0-9_.-]{2,39}$/.test(clean)) {
    return {
      valid: false,
      message: 'Handle must start with a letter and be 3–40 characters (letters, digits, ., _, -).',
    };
  }
  if (hasDummyToken(clean)) {
    return {
      valid: false,
      message: 'Please enter a valid custodian handle, not placeholder text.',
    };
  }
  return { valid: true };
}

export function validateRoleTitle(title: string): ValidationResult {
  const clean = title.trim().replace(/\s+/g, ' ');
  if (!clean || clean.length < 4 || clean.length > 80) {
    return { valid: false, message: 'Role / Position Title must be 4–80 characters.' };
  }
  if (!/^(?=.*[A-Za-z]{3,})[A-Za-z0-9 .,&'/-]+$/.test(clean) || hasDummyToken(clean)) {
    return {
      valid: false,
      message: 'Please enter a valid custodian role title (e.g., Lead Lab Custodian).',
    };
  }
  return { valid: true };
}

export function validateAssetCode(code: string): ValidationResult {
  const clean = code.trim().toUpperCase();
  if (!clean) {
    return { valid: false, message: 'Asset Code cannot be blank or spaces only.' };
  }
  if (/\s/.test(clean)) {
    return { valid: false, message: 'Asset Code must not contain spaces.' };
  }
  if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9][A-Za-z0-9-]{2,19}$/.test(clean)) {
    return {
      valid: false,
      message: 'Asset Code must contain letters and numbers (e.g., LAB-LAP-09).',
    };
  }
  return { valid: true };
}

export function validateMeaningfulText(
  value: string,
  label: string,
  minLen = 5,
  maxLen = 500
): ValidationResult {
  const clean = value.trim().replace(/\s+/g, ' ');
  if (!clean) {
    return { valid: false, message: `${label} cannot be empty or spaces only.` };
  }
  if (clean.length < minLen || clean.length > maxLen) {
    return {
      valid: false,
      message: `${label} must be between ${minLen} and ${maxLen} characters.`,
    };
  }
  if (!/[A-Za-z]{2,}/.test(clean) || /(.)\1{4,}/.test(clean) || hasDummyToken(clean)) {
    return {
      valid: false,
      message: `Please provide a real, descriptive ${label.toLowerCase()}.`,
    };
  }
  return { valid: true };
}
