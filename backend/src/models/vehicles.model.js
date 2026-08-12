const { query } = require('../config/db');

async function listByDriver(driverId) {
  const result = await query('SELECT * FROM vehicles WHERE driver_id = $1 ORDER BY created_at DESC', [driverId]);
  return result.rows;
}

async function findById(id) {
  const result = await query('SELECT * FROM vehicles WHERE id = $1', [id]);
  return result.rows[0];
}

async function findByPlate(plateNumber) {
  const result = await query('SELECT * FROM vehicles WHERE plate_number = $1', [plateNumber]);
  return result.rows[0];
}

async function insertVehicle({ driverId, plateNumber, make, model, color }) {
  const result = await query(
    `INSERT INTO vehicles (driver_id, plate_number, make, model, color)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [driverId, plateNumber, make || null, model || null, color || null]
  );
  return result.rows[0];
}

async function deleteById(id) {
  await query('DELETE FROM vehicles WHERE id = $1', [id]);
}

module.exports = { listByDriver, findById, findByPlate, insertVehicle, deleteById };
