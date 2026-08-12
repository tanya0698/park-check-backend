const { generateResetCode, hashResetCode } = require('../../src/utils/resetCode');

describe('resetCode utils', () => {
  test('generateResetCode produces a 6-digit numeric string', () => {
    const code = generateResetCode();
    expect(code).toMatch(/^\d{6}$/);
  });

  test('generateResetCode produces varying codes', () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateResetCode()));
    expect(codes.size).toBeGreaterThan(1);
  });

  test('hashResetCode is deterministic for the same input', () => {
    expect(hashResetCode('123456')).toBe(hashResetCode('123456'));
  });

  test('hashResetCode differs for different inputs', () => {
    expect(hashResetCode('123456')).not.toBe(hashResetCode('654321'));
  });
});
