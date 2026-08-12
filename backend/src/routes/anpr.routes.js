const router = require('express').Router();
const { validate } = require('../middleware/validate');
const { anprLimiter } = require('../middleware/rateLimiters');
const controller = require('../controllers/anpr.controller');
const { simulateScanSchema } = require('../validators/anpr.validators');

router.post('/simulate-scan', anprLimiter, validate(simulateScanSchema), controller.simulateScan);

module.exports = router;
