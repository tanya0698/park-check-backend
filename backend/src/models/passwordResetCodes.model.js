const { query } = require('../config/db');

async function insertCode({ driverId, codeHash, expiresAt }) {
  await query(
    `INSERT INTO password_reset_codes (driver_id, code_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [driverId, codeHash, expiresAt]
  );
}

async function findValidByDriverAndHash(driverId, codeHash) {
  const result = await query(
    `SELECT * FROM password_reset_codes
     WHERE driver_id = $1 AND code_hash = $2
       AND used_at IS NULL AND expires_at > now()`,
    [driverId, codeHash]
  );
  return result.rows[0];
}

async function markUsed(id) {
  await query('UPDATE password_reset_codes SET used_at = now() WHERE id = $1', [id]);
}

// Invalidates any still-outstanding codes for this driver — called when a
// fresh code is requested, so only the most recently emailed code works.
async function invalidateAllForDriver(driverId) {
  await query(
    `UPDATE password_reset_codes SET used_at = now()
     WHERE driver_id = $1 AND used_at IS NULL`,
    [driverId]
  );
}

module.exports = { insertCode, findValidByDriverAndHash, markUsed, invalidateAllForDriver };
