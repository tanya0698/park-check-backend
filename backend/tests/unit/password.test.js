const { hashPassword, comparePassword } = require('../../src/utils/password');

describe('password utils', () => {
  test('a hashed password matches its original plaintext', async () => {
    const hash = await hashPassword('Sup3rSecret!');
    await expect(comparePassword('Sup3rSecret!', hash)).resolves.toBe(true);
  });

  test('a hashed password does not match the wrong plaintext', async () => {
    const hash = await hashPassword('Sup3rSecret!');
    await expect(comparePassword('WrongPassword', hash)).resolves.toBe(false);
  });
});
