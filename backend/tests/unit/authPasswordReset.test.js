jest.mock('../../src/models/drivers.model');
jest.mock('../../src/models/refreshTokens.model');
jest.mock('../../src/models/passwordResetCodes.model');
jest.mock('../../src/config/mailer');

const driversModel = require('../../src/models/drivers.model');
const refreshTokensModel = require('../../src/models/refreshTokens.model');
const passwordResetCodesModel = require('../../src/models/passwordResetCodes.model');
const { sendMail } = require('../../src/config/mailer');
const authService = require('../../src/services/auth.service');

describe('auth.service.forgotPassword', () => {
  beforeEach(() => jest.clearAllMocks());

  test('sends a reset code email when the driver exists', async () => {
    driversModel.findByEmail.mockResolvedValue({ id: 1, email: 'demo@parkcheck.local', is_active: true });

    await authService.forgotPassword('demo@parkcheck.local');

    expect(passwordResetCodesModel.invalidateAllForDriver).toHaveBeenCalledWith(1);
    expect(passwordResetCodesModel.insertCode).toHaveBeenCalledWith(
      expect.objectContaining({ driverId: 1 })
    );
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'demo@parkcheck.local' })
    );
  });

  test('does nothing (no error, no email) when the email is not registered', async () => {
    driversModel.findByEmail.mockResolvedValue(undefined);

    await expect(authService.forgotPassword('nobody@example.com')).resolves.toBeUndefined();

    expect(passwordResetCodesModel.insertCode).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  test('does not throw even if sending the email fails', async () => {
    driversModel.findByEmail.mockResolvedValue({ id: 1, email: 'demo@parkcheck.local', is_active: true });
    sendMail.mockRejectedValue(new Error('SMTP down'));

    await expect(authService.forgotPassword('demo@parkcheck.local')).resolves.toBeUndefined();
  });
});

describe('auth.service.resetPassword', () => {
  beforeEach(() => jest.clearAllMocks());

  test('updates the password and revokes existing sessions on a valid code', async () => {
    driversModel.findByEmail.mockResolvedValue({ id: 1, email: 'demo@parkcheck.local' });
    passwordResetCodesModel.findValidByDriverAndHash.mockResolvedValue({ id: 99 });

    await authService.resetPassword({ email: 'demo@parkcheck.local', code: '123456', newPassword: 'NewPass@1234' });

    expect(passwordResetCodesModel.markUsed).toHaveBeenCalledWith(99);
    expect(driversModel.updatePasswordHash).toHaveBeenCalledWith(1, expect.any(String));
    expect(refreshTokensModel.revokeAllForDriver).toHaveBeenCalledWith(1);
  });

  test('rejects an invalid or expired code', async () => {
    driversModel.findByEmail.mockResolvedValue({ id: 1, email: 'demo@parkcheck.local' });
    passwordResetCodesModel.findValidByDriverAndHash.mockResolvedValue(undefined);

    await expect(
      authService.resetPassword({ email: 'demo@parkcheck.local', code: '000000', newPassword: 'NewPass@1234' })
    ).rejects.toThrow('Invalid or expired reset code');

    expect(driversModel.updatePasswordHash).not.toHaveBeenCalled();
  });

  test('rejects when the email is not registered', async () => {
    driversModel.findByEmail.mockResolvedValue(undefined);

    await expect(
      authService.resetPassword({ email: 'nobody@example.com', code: '123456', newPassword: 'NewPass@1234' })
    ).rejects.toThrow('Invalid or expired reset code');
  });
});
