const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
  dateStrings: true, // DATE / DATETIME come back as plain strings, so no time zone shifting
  decimalNumbers: true, // SUM() / AVG() come back as numbers instead of strings
});

// Run one query. Returns the rows (SELECT) or the result header (INSERT / UPDATE / DELETE).
async function query(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return result;
}

// Run several queries as one all-or-nothing unit. `work` receives a connection: use conn.query(...).
async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, query, withTransaction };
