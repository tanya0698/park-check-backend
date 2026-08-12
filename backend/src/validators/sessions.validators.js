const Joi = require('joi');

const startSessionSchema = Joi.object({
  vehicleId: Joi.number().integer().required(),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
});

module.exports = { startSessionSchema };
