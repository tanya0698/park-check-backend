const rateLimit = require('express-rate-limit');

function createLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message },
  });
}

// Registration/login are the most exposed unauthenticated write endpoints — the
// most likely target for credential-stuffing or spam-account creation.
const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many auth attempts, please try again later.',
});

// Simulated ANPR scan trigger — kept generous since it's used during live demos,
// but still capped to prevent runaway loops from flooding push notifications.
const anprLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many scan requests, please slow down.',
});

module.exports = { createLimiter, authLimiter, anprLimiter };
