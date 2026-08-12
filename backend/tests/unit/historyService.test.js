jest.mock('../../src/models/parkingSessions.model');

const parkingSessionsModel = require('../../src/models/parkingSessions.model');
const historyService = require('../../src/services/history.service');

describe('history.service.getSessionHistory', () => {
  afterEach(() => jest.clearAllMocks());

  test('returns each session as its own row, unaggregated', async () => {
    parkingSessionsModel.listCompletedSessionsByDriver.mockResolvedValue([
      { id: 2, plateNumber: 'ABC1234', startedAt: '2026-07-20T08:00:00Z', endedAt: '2026-07-20T08:45:00Z', expiresAt: '2026-07-20T09:00:00Z', status: 'ended', minutesParked: 45, amountPaid: 0 },
      { id: 1, plateNumber: 'ABC1234', startedAt: '2026-07-18T08:00:00Z', endedAt: null, expiresAt: '2026-07-18T09:00:00Z', status: 'expired', minutesParked: 60, amountPaid: 5 },
    ]);

    const result = await historyService.getSessionHistory(1);

    expect(result).toEqual([
      expect.objectContaining({ id: 2, plateNumber: 'ABC1234', minutesParked: 45, amountPaid: 0 }),
      expect.objectContaining({ id: 1, plateNumber: 'ABC1234', minutesParked: 60, amountPaid: 5 }),
    ]);
    expect(parkingSessionsModel.listCompletedSessionsByDriver).toHaveBeenCalledWith(1);
  });

  test('sessions across different vehicles are not combined', async () => {
    parkingSessionsModel.listCompletedSessionsByDriver.mockResolvedValue([
      { id: 1, plateNumber: 'ABC1234', startedAt: '2026-07-20T08:00:00Z', endedAt: '2026-07-20T08:45:00Z', expiresAt: '2026-07-20T09:00:00Z', status: 'ended', minutesParked: 45, amountPaid: 0 },
      { id: 2, plateNumber: 'ABC0000', startedAt: '2026-07-20T10:00:00Z', endedAt: '2026-07-20T10:30:00Z', expiresAt: '2026-07-20T11:00:00Z', status: 'ended', minutesParked: 30, amountPaid: 0 },
    ]);

    const result = await historyService.getSessionHistory(1);

    expect(result).toHaveLength(2);
    expect(result.map(r => r.plateNumber)).toEqual(['ABC1234', 'ABC0000']);
  });

  test('no completed sessions returns an empty list', async () => {
    parkingSessionsModel.listCompletedSessionsByDriver.mockResolvedValue([]);

    const result = await historyService.getSessionHistory(1);

    expect(result).toEqual([]);
  });
});
