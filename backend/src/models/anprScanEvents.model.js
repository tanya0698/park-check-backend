const { query } = require('../config/db');

async function insertScanEvent({ plateNumber, latitude, longitude, matchedSessionId, matchedArrearsId }) {
  const result = await query(
    `INSERT INTO anpr_scan_events (plate_number, latitude, longitude, matched_session_id, matched_arrears_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [plateNumber, latitude ?? null, longitude ?? null, matchedSessionId || null, matchedArrearsId || null]
  );
  return result.rows[0];
}

module.exports = { insertScanEvent };
