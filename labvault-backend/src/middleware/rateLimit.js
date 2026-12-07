const rateLimit = require('express-rate-limit');

const tooMany = { message: 'Too many attempts. Please wait a few minutes and try again.' };

// Login and register: slows down password guessing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany,
});

// The "Student ID available?" check on the register form
const idCheckLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany,
});

module.exports = { authLimiter, idCheckLimiter };
