const Joi = require('joi');

const searchArrearsSchema = Joi.object({
  plateNumber: Joi.string().min(2).max(20).required(),
});

module.exports = { searchArrearsSchema };
