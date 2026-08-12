const Joi = require('joi');

const simulateScanSchema = Joi.object({
  plateNumber: Joi.string().min(2).max(20).required(),
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
});

module.exports = { simulateScanSchema };
