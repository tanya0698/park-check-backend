const sessionsService = require('../services/parkingSessions.service');

async function getActive(req, res, next) {
  try {
    const session = await sessionsService.getActiveSession(req.driver.id);
    res.json(session);
  } catch (err) { next(err); }
}

async function start(req, res, next) {
  try {
    const session = await sessionsService.startSession(req.driver.id, req.body);
    res.status(201).json(session);
  } catch (err) { next(err); }
}

async function end(req, res, next) {
  try {
    const session = await sessionsService.endSession(req.driver.id, Number.parseInt(req.params.id, 10));
    res.json(session);
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const sessions = await sessionsService.listMySessions(req.driver.id);
    res.json(sessions);
  } catch (err) { next(err); }
}

module.exports = { getActive, start, end, list };
