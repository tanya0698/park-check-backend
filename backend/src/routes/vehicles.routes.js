const router = require('express').Router();
const { validate } = require('../middleware/validate');
const controller = require('../controllers/vehicles.controller');
const { createVehicleSchema } = require('../validators/vehicles.validators');

router.get('/', controller.list);
router.post('/', validate(createVehicleSchema), controller.create);
router.delete('/:id', controller.remove);

module.exports = router;
