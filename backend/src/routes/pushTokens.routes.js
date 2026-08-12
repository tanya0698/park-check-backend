const router = require('express').Router();
const { validate } = require('../middleware/validate');
const controller = require('../controllers/pushTokens.controller');
const { registerPushTokenSchema } = require('../validators/pushTokens.validators');

router.post('/', validate(registerPushTokenSchema), controller.register);

module.exports = router;
