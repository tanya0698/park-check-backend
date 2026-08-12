const router = require('express').Router();
const { validate } = require('../middleware/validate');
const controller = require('../controllers/sessions.controller');
const { startSessionSchema } = require('../validators/sessions.validators');

router.get('/', controller.list);
router.get('/active', controller.getActive);
router.post('/', validate(startSessionSchema), controller.start);
router.post('/:id/end', controller.end);

module.exports = router;
