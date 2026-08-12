require('../config/env'); // load env first
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const env = require('../config/env');

// Deliberately duplicates db.js's connection config rather than importing
// it — a one-shot script (connect, run, close) has different lifecycle
// needs than the app's long-lived pool, same reasoning as before this file
// ran against SQL Server.
const pool = new Pool({
  connectionString: env.db.connectionString,
  ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
});

async function run() {
  const client = await pool.connect();
  console.log('Connected to Postgres');

  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      filename    VARCHAR(200) NOT NULL UNIQUE,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const applied = await client.query('SELECT 1 FROM schema_migrations WHERE filename = $1', [file]);

    if (applied.rows.length > 0) {
      console.log(`[skip] ${file}`);
      continue;
    }

    console.log(`[run]  ${file}`);
    const sqlText = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    // No GO-batch splitting needed here anymore — GO was a sqlcmd/mssql-only
    // batch separator with no Postgres equivalent, and node-postgres's
    // client.query() already executes a whole multi-statement string in one
    // call.
    await client.query(sqlText);

    await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    console.log(`[done] ${file}`);
  }

  await seedDemoDriver(client);

  client.release();
  await pool.end();
  console.log('Migrations complete');
}

async function seedDemoDriver(client) {
  const { driverEmail, driverPassword } = env.seed;
  const existing = await client.query('SELECT id FROM drivers WHERE email = $1', [driverEmail]);

  if (existing.rows.length > 0) {
    console.log('[skip] Demo driver already exists');
    return;
  }

  const hash = await bcrypt.hash(driverPassword, 12);
  await client.query(
    `INSERT INTO drivers (email, password_hash, full_name, phone)
     VALUES ($1, $2, 'Demo Driver', '+263771234567')`,
    [driverEmail, hash]
  );
  console.log(`[done] Demo driver created: ${driverEmail}`);
}

run().catch(err => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
