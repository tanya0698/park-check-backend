const vehiclesService = require('../services/vehicles.service');

async function list(req, res, next) {
  try {
    const vehicles = await vehiclesService.listMyVehicles(req.driver.id);
    res.json(vehicles);
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const vehicle = await vehiclesService.addVehicle(req.driver.id, req.body);
    res.status(201).json(vehicle);
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    await vehiclesService.removeVehicle(req.driver.id, Number.parseInt(req.params.id, 10));
    res.status(204).send();
  } catch (err) { next(err); }
}

module.exports = { list, create, remove };
