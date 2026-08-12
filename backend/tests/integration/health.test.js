const request = require('supertest');
const app = require('../../src/app');

describe('GET /api/v1/health', () => {
  test('responds with an ok status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
