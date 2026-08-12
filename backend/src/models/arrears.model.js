const { query } = require('../config/db');

async function findByPlate(plateNumber) {
  const result = await query('SELECT * FROM arrears WHERE plate_number = $1 ORDER BY created_at DESC', [plateNumber]);
  return result.rows;
}

async function findUnpaidByPlate(plateNumber) {
  const result = await query(
    'SELECT * FROM arrears WHERE plate_number = $1 AND is_paid = false ORDER BY created_at ASC',
    [plateNumber]
  );
  return result.rows;
}

async function findById(id) {
  const result = await query('SELECT * FROM arrears WHERE id = $1', [id]);
  return result.rows[0];
}

async function insertArrears({ plateNumber, amount, reason, sourceSessionId }) {
  const result = await query(
    `INSERT INTO arrears (plate_number, amount, reason, source_session_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [plateNumber, amount, reason || null, sourceSessionId || null]
  );
  return result.rows[0];
}

async function markPaid(id) {
  const result = await query(
    `UPDATE arrears SET is_paid = true, paid_at = now()
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return result.rows[0];
}

module.exports = {
  findByPlate,
  findUnpaidByPlate,
  findById,
  insertArrears,
  markPaid,
};
