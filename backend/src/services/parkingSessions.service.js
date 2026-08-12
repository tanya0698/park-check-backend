const parkingSessionsModel = require('../models/parkingSessions.model');
const vehiclesService = require('../services/vehicles.service');
const { NotFoundError, ForbiddenError, ConflictError } = require('../utils/errors');
const { transformSnakeToCamelObject } = require('../utils/responseFormatter');
const env = require('../config/env');

async function getActiveSession(driverId) {
  const session = await parkingSessionsModel.findActiveByDriver(driverId);
  return session ? transformSnakeToCamelObject(session) : null;
}

async function startSession(driverId, { vehicleId, latitude, longitude }) {
  const existingActive = await parkingSessionsModel.findActiveByDriver(driverId);
  if (existingActive) {
    throw new ConflictError('You already have an active parking session — end it before starting a new one');
  }

  const vehicle = await vehiclesService.getOwnedVehicle(driverId, vehicleId);

  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + env.parking.sessionMinutes);

  const session = await parkingSessionsModel.insertSession({
    driverId,
    vehicleId,
    plateNumber: vehicle.plate_number,
    latitude,
    longitude,
    expiresAt,
  });
  return transformSnakeToCamelObject(session);
}

async function getOwnedSession(driverId, sessionId) {
  const session = await parkingSessionsModel.findById(sessionId);
  if (!session) throw new NotFoundError('Parking session not found');
  if (session.driver_id !== driverId) throw new ForbiddenError('This session does not belong to you');
  return session;
}

async function endSession(driverId, sessionId) {
  const session = await getOwnedSession(driverId, sessionId);
  if (session.status !== 'active') {
    throw new ConflictError('This session is not active');
  }
  await parkingSessionsModel.endSession(sessionId);
  return getOwnedSession(driverId, sessionId).then(transformSnakeToCamelObject);
}

async function listMySessions(driverId) {
  const rows = await parkingSessionsModel.listByDriver(driverId);
  return transformSnakeToCamelObject(rows);
}

module.exports = { getActiveSession, startSession, endSession, listMySessions, getOwnedSession };
