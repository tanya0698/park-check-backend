const anprScanEventsModel = require('../models/anprScanEvents.model');
const parkingSessionsModel = require('../models/parkingSessions.model');
const arrearsModel = require('../models/arrears.model');
const pushNotificationsService = require('./pushNotifications.service');
const { transformSnakeToCamelObject } = require('../utils/responseFormatter');

// Simulates what a real ANPR enforcement vehicle would do: scan a plate, check it
// against active/overstayed sessions and unpaid arrears, and alert the owning
// driver in real time if there's a problem — no physical hardware involved.
async function simulateScan({ plateNumber, latitude, longitude }) {
  const plate = plateNumber.toUpperCase().trim();

  const activeSession = await parkingSessionsModel.findActiveByPlate(plate);
  const isOverstayed = activeSession && new Date(activeSession.expires_at) < new Date();

  const unpaidArrears = await arrearsModel.findUnpaidByPlate(plate);
  const totalUnpaid = unpaidArrears.reduce((sum, a) => sum + Number(a.amount), 0);

  const event = await anprScanEventsModel.insertScanEvent({
    plateNumber: plate,
    latitude,
    longitude,
    matchedSessionId: activeSession ? activeSession.id : null,
    matchedArrearsId: unpaidArrears[0] ? unpaidArrears[0].id : null,
  });

  if (isOverstayed || unpaidArrears.length > 0) {
    const reasons = [];
    if (isOverstayed) reasons.push('your parking time has expired');
    if (unpaidArrears.length > 0) reasons.push(`you have an outstanding balance of $${totalUnpaid.toFixed(2)}`);

    await pushNotificationsService.sendToPlateOwner(plate, {
      title: 'ANPR scan alert',
      body: `Plate ${plate} was scanned nearby — ${reasons.join(' and ')}.`,
      data: { type: 'anpr_scan', plateNumber: plate },
    });
  }

  return {
    scanEvent: transformSnakeToCamelObject(event),
    isOverstayed: Boolean(isOverstayed),
    unpaidArrears: transformSnakeToCamelObject(unpaidArrears),
    totalUnpaid,
  };
}

module.exports = { simulateScan };
