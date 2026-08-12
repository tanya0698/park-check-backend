const arrearsModel = require('../models/arrears.model');
const { NotFoundError, ConflictError } = require('../utils/errors');
const { transformSnakeToCamelObject } = require('../utils/responseFormatter');

async function searchByPlate(plateNumber) {
  const rows = await arrearsModel.findByPlate(plateNumber.toUpperCase().trim());
  return transformSnakeToCamelObject(rows);
}

async function payMock(arrearsId) {
  const arrears = await arrearsModel.findById(arrearsId);
  if (!arrears) throw new NotFoundError('Arrears record not found');
  if (arrears.is_paid) throw new ConflictError('This arrears record is already paid');

  const updated = await arrearsModel.markPaid(arrearsId);
  return transformSnakeToCamelObject(updated);
}

module.exports = { searchByPlate, payMock };
