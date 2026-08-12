const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

module.exports = function requestLogger(req, res, next) {
  req.requestId = uuidv4();
  const start = Date.now();

  res.on('finish', () => {
    logger.info('HTTP request', {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
      ip: req.ip,
    });
  });

  next();
};
