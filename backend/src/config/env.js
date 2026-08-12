require('dotenv').config();

const required = ['DATABASE_URL', 'JWT_SECRET'];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') === 'development',

  db: {
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DB_SSL === 'true',
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresDays: parseInt(process.env.REFRESH_TOKEN_EXPIRES_DAYS || '30', 10),
  },

  parking: {
    sessionMinutes: parseInt(process.env.PARKING_SESSION_MINUTES || '60', 10),
    warningMinutesBefore: parseInt(process.env.PARKING_WARNING_MINUTES_BEFORE || '10', 10),
  },

  smtp: {
    host: process.env.EMAIL_HOST || 'smtp.mailtrap.io',
    port: parseInt(process.env.EMAIL_PORT || '2525', 10),
    secure: process.env.EMAIL_SECURE === 'true' || process.env.EMAIL_PORT === '465',
    user: process.env.EMAIL_USERNAME || '',
    pass: process.env.EMAIL_PASSWORD || '',
    from: process.env.MAIL_FROM || 'noreply@parkcheck.local',
  },

  passwordReset: {
    codeExpiresMinutes: parseInt(process.env.PASSWORD_RESET_CODE_EXPIRES_MINUTES || '15', 10),
  },

  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:8081',

  seed: {
    driverEmail: process.env.SEED_DRIVER_EMAIL || 'demo@parkcheck.local',
    driverPassword: process.env.SEED_DRIVER_PASSWORD || 'Demo@12345',
  },
};
