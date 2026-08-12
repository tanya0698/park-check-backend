const router = require('express').Router();
const controller = require('../controllers/history.controller');

router.get('/sessions', controller.getSessionHistory);

module.exports = router;
