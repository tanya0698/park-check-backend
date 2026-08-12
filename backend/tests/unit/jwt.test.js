const { signAccessToken, verifyAccessToken, generateRefreshToken, hashRefreshToken } = require('../../src/utils/jwt');

describe('jwt utils', () => {
  test('signAccessToken produces a token verifyAccessToken can decode', () => {
    const token = signAccessToken({ id: 42, email: 'driver@example.com' });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe(42);
    expect(payload.email).toBe('driver@example.com');
  });

  test('verifyAccessToken rejects a tampered token', () => {
    const token = signAccessToken({ id: 1, email: 'a@b.com' });
    expect(() => verifyAccessToken(token + 'tampered')).toThrow();
  });

  test('generateRefreshToken produces unique values', () => {
    const a = generateRefreshToken();
    const b = generateRefreshToken();
    expect(a).not.toEqual(b);
    expect(a.length).toBeGreaterThan(0);
  });

  test('hashRefreshToken is deterministic for the same input', () => {
    const token = generateRefreshToken();
    expect(hashRefreshToken(token)).toBe(hashRefreshToken(token));
  });

  test('hashRefreshToken differs for different inputs', () => {
    expect(hashRefreshToken('a')).not.toBe(hashRefreshToken('b'));
  });
});
