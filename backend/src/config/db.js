const { Pool, types } = require('pg');
const env = require('./env');
const logger = require('../utils/logger');

// pg returns NUMERIC/DECIMAL columns as strings by default, to avoid silent
// float-precision loss on arbitrary-precision values. This project only
// ever stores currency in DECIMAL(10,2) (arrears.amount), so parsing as a
// float is safe here and keeps that field behaving as a JS number exactly
// like it did under mssql — without this, `.amount` would silently become
// the string "15.00" instead of the number 15, breaking any
// arithmetic/`.toFixed()` on it downstream.
types.setTypeParser(1700, val => parseFloat(val)); // 1700 = NUMERIC/DECIMAL OID

const pool = new Pool({
  connectionString: env.db.connectionString,
  ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 30000,
});

pool.on('error', err => {
  logger.error('Unexpected Postgres pool error', { error: err.message });
});

async function connect() {
  // pg.Pool connects lazily on first query; this eager ping fails fast at
  // boot on a bad DATABASE_URL, mirroring the old eager sql.connect().
  const client = await pool.connect();
  client.release();
  logger.info('Postgres connected');
  return pool;
}

// `values` is a plain ordered array bound to $1, $2, ... placeholders in the
// SQL text — mssql's named @param/.input() binding has no pg equivalent.
async function query(queryStr, values = []) {
  return pool.query(queryStr, values);
}

async function close() {
  await pool.end();
}

module.exports = { connect, query, close, pool };
