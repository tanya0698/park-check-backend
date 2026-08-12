const { query } = require('../config/db');

async function insertToken({ driverId, tokenHash, expiresAt }) {
  await query(
    `INSERT INTO refresh_tokens (driver_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [driverId, tokenHash, expiresAt]
  );
}

async function findValidByHash(tokenHash) {
  const result = await query(
    `SELECT * FROM refresh_tokens
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()`,
    [tokenHash]
  );
  return result.rows[0];
}

async function revokeById(id) {
  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1', [id]);
}

async function revokeByHash(tokenHash) {
  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1', [tokenHash]);
}

// Called after a password reset — every existing session should be forced
// to log in again with the new password, not just the device that reset it.
async function revokeAllForDriver(driverId) {
  await query('UPDATE refresh_tokens SET revoked_at = now() WHERE driver_id = $1 AND revoked_at IS NULL', [driverId]);
}

module.exports = { insertToken, findValidByHash, revokeById, revokeByHash, revokeAllForDriver };
