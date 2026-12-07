const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const positiveNumber = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const PLACEHOLDER_SECRET = 'change-this-to-a-long-random-string';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: positiveNumber(process.env.PORT, 3000),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: positiveNumber(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'labvault',
  },
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  passwordMinLength: positiveNumber(process.env.PASSWORD_MIN_LENGTH, 8),
  bcryptRounds: positiveNumber(process.env.BCRYPT_ROUNDS, 10),
  maxBorrowDays: positiveNumber(process.env.MAX_BORROW_DAYS, 14),
  maxUploadBytes: positiveNumber(process.env.MAX_UPLOAD_MB, 2) * 1024 * 1024,

  // Called by server.js only, so helper scripts (create-admin, seed-demo) do not need a JWT secret.
  assertServerConfig() {
    const { secret } = env.jwt;
    if (!secret) {
      console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
      process.exit(1);
    }
    if (env.nodeEnv === 'production' && (secret === PLACEHOLDER_SECRET || secret.length < 32)) {
      console.error('JWT_SECRET must be a random string of at least 32 characters in production.');
      process.exit(1);
    }
    if (secret === PLACEHOLDER_SECRET) {
      console.warn('Warning: JWT_SECRET is still the placeholder value. Change it in .env.');
    }
  },
};

module.exports = env;
