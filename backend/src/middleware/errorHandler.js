const logger = require('../utils/logger');
const { AppError } = require('../utils/errors');

module.exports = function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const body = { message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  if (err.name === 'ValidationError') {
    return res.status(422).json({ message: err.message });
  }

  logger.error('Unhandled error', {
    requestId: req.requestId,
    error: err.message,
    stack: err.stack,
  });

  const isDev = process.env.NODE_ENV === 'development';
  const message = isDev ? err.message : 'An unexpected error occurred';
  const body = { message };
  if (isDev) body.stack = err.stack;
  return res.status(500).json(body);
};
