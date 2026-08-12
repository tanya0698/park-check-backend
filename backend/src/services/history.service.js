const parkingSessionsModel = require('../models/parkingSessions.model');

// Returns each completed session as its own row — no monthly/vehicle
// aggregation. The mobile app groups these by plate for display, but the
// figures themselves (duration, amount paid) always belong to one real
// session, never a summed total.
async function getSessionHistory(driverId) {
  return parkingSessionsModel.listCompletedSessionsByDriver(driverId);
}

module.exports = { getSessionHistory };
