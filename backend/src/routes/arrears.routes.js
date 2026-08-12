const router = require('express').Router();
const { validate } = require('../middleware/validate');
const controller = require('../controllers/arrears.controller');
const { searchArrearsSchema } = require('../validators/arrears.validators');

router.get('/', validate(searchArrearsSchema, 'query'), controller.search);
router.post('/:id/pay-mock', controller.payMock);

module.exports = router;
