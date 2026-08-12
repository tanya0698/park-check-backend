const vehiclesModel = require('../models/vehicles.model');
const { NotFoundError, ForbiddenError, ConflictError } = require('../utils/errors');
const { transformSnakeToCamelObject } = require('../utils/responseFormatter');

async function listMyVehicles(driverId) {
  const rows = await vehiclesModel.listByDriver(driverId);
  return transformSnakeToCamelObject(rows);
}

async function addVehicle(driverId, data) {
  const plateNumber = data.plateNumber.toUpperCase().trim();
  const existing = await vehiclesModel.findByPlate(plateNumber);
  if (existing) {
    throw new ConflictError('This plate is already registered');
  }

  const vehicle = await vehiclesModel.insertVehicle({ driverId, ...data, plateNumber });
  return transformSnakeToCamelObject(vehicle);
}

async function getOwnedVehicle(driverId, vehicleId) {
  const vehicle = await vehiclesModel.findById(vehicleId);
  if (!vehicle) throw new NotFoundError('Vehicle not found');
  if (vehicle.driver_id !== driverId) throw new ForbiddenError('This vehicle does not belong to you');
  return vehicle;
}

async function removeVehicle(driverId, vehicleId) {
  await getOwnedVehicle(driverId, vehicleId);
  await vehiclesModel.deleteById(vehicleId);
}

module.exports = { listMyVehicles, addVehicle, getOwnedVehicle, removeVehicle };
