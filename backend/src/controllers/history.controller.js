const historyService = require('../services/history.service');

async function getSessionHistory(req, res, next) {
  try {
    const history = await historyService.getSessionHistory(req.driver.id);
    res.json(history);
  } catch (err) { next(err); }
}

module.exports = { getSessionHistory };
