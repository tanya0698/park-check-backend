const driversModel = require('../models/drivers.model');
const refreshTokensModel = require('../models/refreshTokens.model');
const passwordResetCodesModel = require('../models/passwordResetCodes.model');
const { hashPassword, comparePassword } = require('../utils/password');
const { signAccessToken, generateRefreshToken, hashRefreshToken } = require('../utils/jwt');
const { generateResetCode, hashResetCode } = require('../utils/resetCode');
const { ConflictError, UnauthorizedError } = require('../utils/errors');
const { transformSnakeToCamelObject } = require('../utils/responseFormatter');
const { sendMail } = require('../config/mailer');
const logger = require('../utils/logger');
const env = require('../config/env');

function refreshExpiryDate() {
  const expires = new Date();
  expires.setDate(expires.getDate() + env.jwt.refreshExpiresDays);
  return expires;
}

async function issueTokenPair(driver) {
  const accessToken = signAccessToken(driver);
  const refreshToken = generateRefreshToken();
  await refreshTokensModel.insertToken({
    driverId: driver.id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshExpiryDate(),
  });
  return { accessToken, refreshToken };
}

function publicDriver(driver) {
  const { password_hash, ...rest } = driver;
  return transformSnakeToCamelObject(rest);
}

async function register({ email, password, fullName, phone }) {
  const existing = await driversModel.findByEmail(email);
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await hashPassword(password);
  const driver = await driversModel.insertDriver({ email, passwordHash, fullName, phone });
  const tokens = await issueTokenPair(driver);
  return { driver: publicDriver(driver), ...tokens };
}

async function login({ email, password }) {
  const driver = await driversModel.findByEmail(email);
  if (!driver || !driver.is_active) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const matches = await comparePassword(password, driver.password_hash);
  if (!matches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const tokens = await issueTokenPair(driver);
  return { driver: publicDriver(driver), ...tokens };
}

async function refresh(refreshToken) {
  const tokenHash = hashRefreshToken(refreshToken);
  const stored = await refreshTokensModel.findValidByHash(tokenHash);
  if (!stored) {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  // Rotate: revoke the old token, issue a fresh pair.
  await refreshTokensModel.revokeById(stored.id);

  const driver = await driversModel.findById(stored.driver_id);
  if (!driver || !driver.is_active) {
    throw new UnauthorizedError('Account no longer active');
  }

  const tokens = await issueTokenPair(driver);
  return { driver: publicDriver(driver), ...tokens };
}

async function logout(refreshToken) {
  const tokenHash = hashRefreshToken(refreshToken);
  await refreshTokensModel.revokeByHash(tokenHash);
}

function resetCodeExpiryDate() {
  const expires = new Date();
  expires.setMinutes(expires.getMinutes() + env.passwordReset.codeExpiresMinutes);
  return expires;
}

// Deliberately does not reveal whether the email is registered — always
// resolves the same way to the caller, so this can't be used to enumerate
// valid accounts. Only actually sends an email when a matching driver exists.
async function forgotPassword(email) {
  const driver = await driversModel.findByEmail(email);
  if (!driver || !driver.is_active) return;

  await passwordResetCodesModel.invalidateAllForDriver(driver.id);

  const code = generateResetCode();
  await passwordResetCodesModel.insertCode({
    driverId: driver.id,
    codeHash: hashResetCode(code),
    expiresAt: resetCodeExpiryDate(),
  });

  try {
    await sendMail({
      to: driver.email,
      subject: 'Your Park-Check password reset code',
      text: `Your password reset code is ${code}. It expires in ${env.passwordReset.codeExpiresMinutes} minutes. If you didn't request this, you can ignore this email.`,
      html: `<p>Your password reset code is <strong>${code}</strong>.</p><p>It expires in ${env.passwordReset.codeExpiresMinutes} minutes. If you didn't request this, you can ignore this email.</p>`,
    });
  } catch (err) {
    // The code is already stored and valid even if the email bounces/fails to
    // send — log it so the failure is visible without leaking to the caller
    // (which would otherwise reveal that this email is registered).
    logger.error('Failed to send password reset email', { driverId: driver.id, error: err.message });
  }
}

async function resetPassword({ email, code, newPassword }) {
  const driver = await driversModel.findByEmail(email);
  if (!driver) {
    throw new UnauthorizedError('Invalid or expired reset code');
  }

  const stored = await passwordResetCodesModel.findValidByDriverAndHash(driver.id, hashResetCode(code));
  if (!stored) {
    throw new UnauthorizedError('Invalid or expired reset code');
  }

  await passwordResetCodesModel.markUsed(stored.id);

  const passwordHash = await hashPassword(newPassword);
  await driversModel.updatePasswordHash(driver.id, passwordHash);

  // Force every existing session to log in again with the new password.
  await refreshTokensModel.revokeAllForDriver(driver.id);
}

module.exports = { register, login, refresh, logout, forgotPassword, resetPassword };
