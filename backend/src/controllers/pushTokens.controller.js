const pushTokensModel = require('../models/pushTokens.model');

async function register(req, res, next) {
  try {
    await pushTokensModel.upsertToken({ driverId: req.driver.id, ...req.body });
    res.status(204).send();
  } catch (err) { next(err); }
}

module.exports = { register };
