const { query } = require('../config/db');

async function findByEmail(email) {
  const result = await query('SELECT * FROM drivers WHERE email = $1', [email]);
  return result.rows[0];
}

async function findById(id) {
  const result = await query('SELECT * FROM drivers WHERE id = $1', [id]);
  return result.rows[0];
}

async function insertDriver({ email, passwordHash, fullName, phone }) {
  const result = await query(
    `INSERT INTO drivers (email, password_hash, full_name, phone)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [email, passwordHash, fullName, phone || null]
  );
  return result.rows[0];
}

async function updatePasswordHash(id, passwordHash) {
  await query('UPDATE drivers SET password_hash = $1, updated_at = now() WHERE id = $2', [passwordHash, id]);
}

module.exports = { findByEmail, findById, insertDriver, updatePasswordHash };
