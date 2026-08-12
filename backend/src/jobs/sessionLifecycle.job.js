const cron = require('node-cron');
const parkingSessionsModel = require('../models/parkingSessions.model');
const arrearsModel = require('../models/arrears.model');
const pushNotificationsService = require('../services/pushNotifications.service');
const logger = require('../utils/logger');
const env = require('../config/env');

// Standard overstay fine applied when a session runs past its 60-minute window
// without the driver ending it — mirrors the clamping fine described in the
// project's problem statement.
const OVERSTAY_FINE_AMOUNT = 15.0;

// Server-triggered warning push — the reliable counterpart to the mobile
// app's local-scheduled notification. The local one depends on Android's
// exact-alarm permission (and, in practice, on which app shell it's actually
// running in) and can be silently delayed or dropped; this one is driven by
// the server's own clock and delivered via Expo, so it doesn't depend on
// anything the device has to be granted or awake for — but still requires
// the OS to display it. The two are intentionally redundant — whichever
// gets there first.
async function sendWarnings() {
  const needingWarning = await parkingSessionsModel.findSessionsNeedingWarning(env.parking.warningMinutesBefore);

  for (const session of needingWarning) {
    try {
      await pushNotificationsService.sendToDriver(session.driver_id, {
        title: 'Parking time almost up',
        body: `You have about ${env.parking.warningMinutesBefore} minutes left before your parking session for ${session.plate_number} expires.`,
        data: { type: 'session_warning', sessionId: session.id },
      });
      await parkingSessionsModel.markWarningSent(session.id);
    } catch (err) {
      logger.error('Failed to send session warning push', { sessionId: session.id, error: err.message });
    }
  }

  if (needingWarning.length > 0) {
    logger.info('Session lifecycle job sent warning pushes', { count: needingWarning.length });
  }
}

async function runOnce() {
  await sendWarnings();

  const expired = await parkingSessionsModel.expireOverdueSessions();

  for (const session of expired) {
    try {
      await arrearsModel.insertArrears({
        plateNumber: session.plate_number,
        amount: OVERSTAY_FINE_AMOUNT,
        reason: `Overstay fine — parking session #${session.id} ran past its 60-minute limit`,
        sourceSessionId: session.id,
      });

      await pushNotificationsService.sendToDriver(session.driver_id, {
        title: 'Parking time expired',
        body: `Your parking session for ${session.plate_number} has expired — a $${OVERSTAY_FINE_AMOUNT.toFixed(2)} overstay fine has been added.`,
        data: { type: 'session_expired', sessionId: session.id },
      });
    } catch (err) {
      logger.error('Failed to process expired session', { sessionId: session.id, error: err.message });
    }
  }

  if (expired.length > 0) {
    logger.info('Session lifecycle job processed expired sessions', { count: expired.length });
  }
}

function start() {
  // Every minute — the countdown itself lives client-side, this is the backup
  // reconciliation pass that keeps status/history/arrears consistent server-side.
  cron.schedule('* * * * *', () => {
    runOnce().catch(err => logger.error('Session lifecycle job failed', { error: err.message }));
  });
  logger.info('Session lifecycle job scheduled (every 1 minute)');
}

module.exports = { start, runOnce };
