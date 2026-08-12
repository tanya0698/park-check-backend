const { Expo } = require('expo-server-sdk');
const pushTokensModel = require('../models/pushTokens.model');
const logger = require('../utils/logger');

const expo = new Expo();

async function sendToDriver(driverId, { title, body, data }) {
  const tokens = await pushTokensModel.findByDriver(driverId);
  return sendToTokens(tokens, { title, body, data });
}

async function sendToPlateOwner(plateNumber, { title, body, data }) {
  const tokens = await pushTokensModel.findByPlate(plateNumber);
  return sendToTokens(tokens, { title, body, data });
}

async function sendToTokens(tokenRows, { title, body, data }) {
  const messages = tokenRows
    .filter(row => Expo.isExpoPushToken(row.expo_push_token))
    // priority: 'high' — Android otherwise treats these as normal-priority,
    // which it can defer on a sleeping/Doze-idle device to save battery
    // instead of delivering promptly.
    .map(row => ({ to: row.expo_push_token, sound: 'default', priority: 'high', title, body, data }));

  if (messages.length === 0) {
    // Not an error — but a silent no-op here previously looked identical to a
    // real send in the caller's logs (the lifecycle job logs "sent warning
    // pushes" based on eligible sessions, not actual deliveries), which once
    // masked a driver having zero registered push tokens for a long time.
    logger.info('No push sent — no registered tokens for these recipients', { recipientCount: tokenRows.length });
    return [];
  }

  const chunks = expo.chunkPushNotifications(messages);
  const tickets = [];
  for (const chunk of chunks) {
    try {
      const receipts = await expo.sendPushNotificationsAsync(chunk);
      // A non-2xx HTTP response throws (caught below), but Expo can also
      // return 200 with a per-message ticket status of 'error' — e.g. a
      // stale/uninstalled token reports DeviceNotRegistered here without
      // ever throwing, so it has to be checked explicitly.
      for (const ticket of receipts) {
        if (ticket.status === 'error') {
          logger.error('Push ticket reported a delivery error', { error: ticket.message, details: ticket.details });
        }
      }
      tickets.push(...receipts);
    } catch (err) {
      logger.error('Failed to send push notification chunk', { error: err.message });
    }
  }
  return tickets;
}

module.exports = { sendToDriver, sendToPlateOwner };
