const Joi = require('joi');

const registerPushTokenSchema = Joi.object({
  expoPushToken: Joi.string().required(),
  deviceInfo: Joi.string().max(255).optional().allow(''),
});

module.exports = { registerPushTokenSchema };
