const { query } = require('../config/db');

// Single atomic upsert — migration 006 already gives expo_push_token a
// UNIQUE constraint, so ON CONFLICT replaces the old select-then-branch
// (two round trips, with a real race window between them if two requests
// for the same token landed at once).
async function upsertToken({ driverId, expoPushToken, deviceInfo }) {
  await query(
    `INSERT INTO push_tokens (driver_id, expo_push_token, device_info)
     VALUES ($1, $2, $3)
     ON CONFLICT (expo_push_token)
     DO UPDATE SET driver_id = EXCLUDED.driver_id, device_info = EXCLUDED.device_info, updated_at = now()`,
    [driverId, expoPushToken, deviceInfo || null]
  );
}

async function findByDriver(driverId) {
  const result = await query('SELECT * FROM push_tokens WHERE driver_id = $1', [driverId]);
  return result.rows;
}

// Used by the ANPR flow: find the tokens of whichever driver currently owns the plate.
async function findByPlate(plateNumber) {
  const result = await query(
    `SELECT pt.* FROM push_tokens pt
     INNER JOIN vehicles v ON v.driver_id = pt.driver_id
     WHERE v.plate_number = $1`,
    [plateNumber]
  );
  return result.rows;
}

module.exports = { upsertToken, findByDriver, findByPlate };
