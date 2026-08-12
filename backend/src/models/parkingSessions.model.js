const { query } = require('../config/db');

async function findActiveByDriver(driverId) {
  const result = await query(`SELECT * FROM parking_sessions WHERE driver_id = $1 AND status = 'active'`, [driverId]);
  return result.rows[0];
}

async function findActiveByPlate(plateNumber) {
  const result = await query(`SELECT * FROM parking_sessions WHERE plate_number = $1 AND status = 'active'`, [plateNumber]);
  return result.rows[0];
}

async function findById(id) {
  const result = await query('SELECT * FROM parking_sessions WHERE id = $1', [id]);
  return result.rows[0];
}

async function insertSession({ driverId, vehicleId, plateNumber, latitude, longitude, expiresAt }) {
  const result = await query(
    `INSERT INTO parking_sessions (driver_id, vehicle_id, plate_number, latitude, longitude, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [driverId, vehicleId, plateNumber, latitude, longitude, expiresAt]
  );
  return result.rows[0];
}

async function endSession(id) {
  await query(`UPDATE parking_sessions SET status = 'ended', ended_at = now() WHERE id = $1`, [id]);
}

async function listByDriver(driverId) {
  const result = await query('SELECT * FROM parking_sessions WHERE driver_id = $1 ORDER BY started_at DESC', [driverId]);
  return result.rows;
}

// Auto-transitions overrun active sessions to 'expired' — used by the session
// lifecycle cron job, not a live driver action.
async function expireOverdueSessions() {
  const result = await query(
    `UPDATE parking_sessions
     SET status = 'expired'
     WHERE status = 'active' AND expires_at <= now()
     RETURNING *`
  );
  return result.rows;
}

// Active sessions that have just entered the warning window — bounded on
// both sides (>= warningMinutesBefore remaining, < warningMinutesBefore + 1)
// rather than open-ended down to expiry, so the cron job (running once a
// minute) always catches a session with at least warningMinutesBefore still
// on the clock instead of possibly not catching it until seconds before
// expiry. Skips sessions that already had a warning push sent.
async function findSessionsNeedingWarning(warningMinutesBefore) {
  const result = await query(
    `SELECT * FROM parking_sessions
     WHERE status = 'active'
       AND warning_sent_at IS NULL
       AND expires_at >= now() + ($1 * INTERVAL '1 minute')
       AND expires_at < now() + (($1 + 1) * INTERVAL '1 minute')`,
    [warningMinutesBefore]
  );
  return result.rows;
}

async function markWarningSent(id) {
  await query('UPDATE parking_sessions SET warning_sent_at = now() WHERE id = $1', [id]);
}

// Every completed session for a driver, one row each — not aggregated —
// so History shows a car and its individual sessions rather than a summed
// total. Uses ended_at when the driver ended the session manually, otherwise
// expires_at (the session ran its full course, or the lifecycle job expired
// it). Left-joins the single arrears row (if any) this specific session
// caused, so a per-session overstay fine shows next to the session that
// caused it rather than folded into a monthly sum.
//
// Aliases are double-quoted (AS "plateNumber" etc.) because Postgres folds
// unquoted identifiers to lowercase — mssql didn't do this, and
// history.service.js/the mobile History screen consume these exact camelCase
// keys with no remapping layer, so an unquoted alias here would silently
// break them.
async function listCompletedSessionsByDriver(driverId) {
  const result = await query(
    `SELECT
       ps.id,
       ps.plate_number AS "plateNumber",
       ps.started_at AS "startedAt",
       ps.ended_at AS "endedAt",
       ps.expires_at AS "expiresAt",
       ps.status,
       FLOOR(EXTRACT(EPOCH FROM (COALESCE(ps.ended_at, ps.expires_at) - ps.started_at)) / 60)::int AS "minutesParked",
       COALESCE(a.amount, 0) AS "amountPaid"
     FROM parking_sessions ps
     LEFT JOIN arrears a ON a.source_session_id = ps.id AND a.is_paid = true
     WHERE ps.driver_id = $1 AND ps.status IN ('ended', 'expired')
     ORDER BY ps.started_at DESC`,
    [driverId]
  );
  return result.rows;
}

module.exports = {
  findActiveByDriver,
  findActiveByPlate,
  findById,
  insertSession,
  endSession,
  listByDriver,
  expireOverdueSessions,
  findSessionsNeedingWarning,
  markWarningSent,
  listCompletedSessionsByDriver,
};
