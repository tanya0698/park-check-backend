const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const authMiddleware = require('./middleware/auth');
const env = require('./config/env');

const app = express();

app.use(helmet());

app.use(cors({
  // Mobile-to-API calls aren't CORS-gated (that's a browser enforcement
  // mechanism) — this only matters for `expo start --web`, so it's
  // env-driven rather than hardcoded to whatever's currently deployed.
  origin: (process.env.CORS_ALLOWED_ORIGINS || env.frontendUrl).split(',').map(s => s.trim()).filter(Boolean),
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(requestLogger);

app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false }));

const v1 = express.Router();

v1.use('/health', require('./routes/health.routes'));
v1.use('/config', require('./routes/config.routes'));
v1.use('/auth', require('./routes/auth.routes'));
v1.use('/anpr', require('./routes/anpr.routes'));

// Everything below requires a valid driver access token.
v1.use(authMiddleware);

v1.use('/vehicles', require('./routes/vehicles.routes'));
v1.use('/sessions', require('./routes/sessions.routes'));
v1.use('/arrears', require('./routes/arrears.routes'));
v1.use('/history', require('./routes/history.routes'));
v1.use('/push-tokens', require('./routes/pushTokens.routes'));

app.use('/api/v1', v1);

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

app.use(errorHandler);

module.exports = app;
