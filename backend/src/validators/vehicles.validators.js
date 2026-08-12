const Joi = require('joi');

const createVehicleSchema = Joi.object({
  plateNumber: Joi.string().min(2).max(20).required(),
  make: Joi.string().max(50).optional().allow(''),
  model: Joi.string().max(50).optional().allow(''),
  color: Joi.string().max(30).optional().allow(''),
});

module.exports = { createVehicleSchema };
