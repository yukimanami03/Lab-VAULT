const env = require('./src/config/env');
env.assertServerConfig();

const app = require('./src/app');
const { pool } = require('./src/config/db');

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log(`Database connected (${env.db.database}@${env.db.host}:${env.db.port})`);
  } catch (err) {
    console.error('Cannot connect to the database:', err.message);
    console.error('Check that MySQL is running and the DB_* values in .env are correct.');
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`LabVault API running on http://localhost:${env.port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

start();
