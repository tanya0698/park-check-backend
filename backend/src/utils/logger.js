const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');
const env = require('../config/env');

const logDir = path.join(__dirname, '../../logs');

const formats = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const transports = [
  new winston.transports.Console({
    format: env.isDev
      ? winston.format.combine(winston.format.colorize(), winston.format.simple())
      : formats,
    silent: process.env.NODE_ENV === 'test',
  }),
  new DailyRotateFile({
    dirname: logDir,
    filename: 'app-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxFiles: '30d',
    format: formats,
    silent: process.env.NODE_ENV === 'test',
  }),
];

const logger = winston.createLogger({
  level: env.isDev ? 'debug' : 'info',
  transports,
});

module.exports = logger;
