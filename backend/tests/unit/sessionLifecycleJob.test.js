jest.mock('../../src/models/parkingSessions.model');
jest.mock('../../src/models/arrears.model');
jest.mock('../../src/services/pushNotifications.service');

const parkingSessionsModel = require('../../src/models/parkingSessions.model');
const arrearsModel = require('../../src/models/arrears.model');
const pushNotificationsService = require('../../src/services/pushNotifications.service');
const sessionLifecycleJob = require('../../src/jobs/sessionLifecycle.job');

describe('sessionLifecycle.job.runOnce — warning push', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    parkingSessionsModel.expireOverdueSessions.mockResolvedValue([]);
  });

  test('sends a warning push and marks it sent for sessions entering the warning window', async () => {
    parkingSessionsModel.findSessionsNeedingWarning.mockResolvedValue([
      { id: 1, driver_id: 5, plate_number: 'ABC1234' },
    ]);

    await sessionLifecycleJob.runOnce();

    expect(pushNotificationsService.sendToDriver).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ data: { type: 'session_warning', sessionId: 1 } })
    );
    expect(parkingSessionsModel.markWarningSent).toHaveBeenCalledWith(1);
  });

  test('does nothing when no sessions are in the warning window', async () => {
    parkingSessionsModel.findSessionsNeedingWarning.mockResolvedValue([]);

    await sessionLifecycleJob.runOnce();

    expect(pushNotificationsService.sendToDriver).not.toHaveBeenCalled();
    expect(parkingSessionsModel.markWarningSent).not.toHaveBeenCalled();
  });

  test('still processes other warning sessions if one push fails', async () => {
    parkingSessionsModel.findSessionsNeedingWarning.mockResolvedValue([
      { id: 1, driver_id: 5, plate_number: 'ABC1234' },
      { id: 2, driver_id: 6, plate_number: 'DEF5678' },
    ]);
    pushNotificationsService.sendToDriver
      .mockRejectedValueOnce(new Error('push service down'))
      .mockResolvedValueOnce();

    await sessionLifecycleJob.runOnce();

    expect(parkingSessionsModel.markWarningSent).not.toHaveBeenCalledWith(1);
    expect(parkingSessionsModel.markWarningSent).toHaveBeenCalledWith(2);
  });

  test('does not re-send a warning for the same session across multiple runs (relies on the model query, not job state)', async () => {
    parkingSessionsModel.findSessionsNeedingWarning.mockResolvedValue([]);

    await sessionLifecycleJob.runOnce();
    await sessionLifecycleJob.runOnce();

    expect(parkingSessionsModel.findSessionsNeedingWarning).toHaveBeenCalledTimes(2);
    expect(pushNotificationsService.sendToDriver).not.toHaveBeenCalled();
  });
});

describe('sessionLifecycle.job.runOnce — still expires and fines overstayed sessions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    parkingSessionsModel.findSessionsNeedingWarning.mockResolvedValue([]);
  });

  test('unaffected by the new warning step', async () => {
    parkingSessionsModel.expireOverdueSessions.mockResolvedValue([
      { id: 9, driver_id: 5, plate_number: 'ABC1234' },
    ]);

    await sessionLifecycleJob.runOnce();

    expect(arrearsModel.insertArrears).toHaveBeenCalledWith(
      expect.objectContaining({ plateNumber: 'ABC1234', sourceSessionId: 9 })
    );
    expect(pushNotificationsService.sendToDriver).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ data: { type: 'session_expired', sessionId: 9 } })
    );
  });
});
