const anprService = require('../services/anpr.service');

async function simulateScan(req, res, next) {
  try {
    const result = await anprService.simulateScan(req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
}

module.exports = { simulateScan };
