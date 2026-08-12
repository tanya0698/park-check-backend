jest.mock('../../src/models/anprScanEvents.model');
jest.mock('../../src/models/parkingSessions.model');
jest.mock('../../src/models/arrears.model');
jest.mock('../../src/services/pushNotifications.service');

const anprScanEventsModel = require('../../src/models/anprScanEvents.model');
const parkingSessionsModel = require('../../src/models/parkingSessions.model');
const arrearsModel = require('../../src/models/arrears.model');
const pushNotificationsService = require('../../src/services/pushNotifications.service');
const anprService = require('../../src/services/anpr.service');

describe('anpr.service.simulateScan', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    anprScanEventsModel.insertScanEvent.mockResolvedValue({ id: 1, plate_number: 'ABC1234' });
  });

  test('sends a push notification when the plate has unpaid arrears', async () => {
    parkingSessionsModel.findActiveByPlate.mockResolvedValue(null);
    arrearsModel.findUnpaidByPlate.mockResolvedValue([{ id: 5, amount: '15.00' }]);

    const result = await anprService.simulateScan({ plateNumber: 'abc1234' });

    expect(result.totalUnpaid).toBe(15);
    expect(pushNotificationsService.sendToPlateOwner).toHaveBeenCalledWith(
      'ABC1234',
      expect.objectContaining({ data: { type: 'anpr_scan', plateNumber: 'ABC1234' } })
    );
  });

  test('sends a push notification when the session has overstayed, even with no arrears', async () => {
    const pastExpiry = new Date(Date.now() - 60 * 1000).toISOString();
    parkingSessionsModel.findActiveByPlate.mockResolvedValue({ id: 9, expires_at: pastExpiry });
    arrearsModel.findUnpaidByPlate.mockResolvedValue([]);

    const result = await anprService.simulateScan({ plateNumber: 'DEF5678' });

    expect(result.isOverstayed).toBe(true);
    expect(pushNotificationsService.sendToPlateOwner).toHaveBeenCalled();
  });

  test('does not send a push notification for a clean plate', async () => {
    parkingSessionsModel.findActiveByPlate.mockResolvedValue(null);
    arrearsModel.findUnpaidByPlate.mockResolvedValue([]);

    const result = await anprService.simulateScan({ plateNumber: 'CLEAN1' });

    expect(result.isOverstayed).toBe(false);
    expect(result.totalUnpaid).toBe(0);
    expect(pushNotificationsService.sendToPlateOwner).not.toHaveBeenCalled();
  });
});
