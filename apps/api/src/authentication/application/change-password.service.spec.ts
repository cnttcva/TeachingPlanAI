import type { AuthenticatedPrincipal } from './authenticated-principal';
import type { ChangePasswordRepository } from './change-password.repository-port';
import {
  ChangePasswordConflictError,
  ChangePasswordService,
  ChangePasswordUnauthorizedError,
  ChangePasswordValidationError,
} from './change-password.service';
import type { PasswordVerifier } from './password-verifier-port';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

function createHarness(options?: {
  readonly passwordMatches?: boolean;
  readonly updateResult?: 'UPDATED' | 'NOT_FOUND' | 'STALE';
}) {
  const repository: jest.Mocked<ChangePasswordRepository> = {
    readCredential: jest.fn().mockResolvedValue({
      passwordHash: 'persisted-scrypt-hash',
      passwordAlgorithm: 'SCRYPT',
      status: 'ACTIVE',
      revision: 4,
    }),
    replacePasswordAndRevokeSessions: jest
      .fn()
      .mockResolvedValue(options?.updateResult ?? 'UPDATED'),
  };

  const verify = jest.fn(
    async (_password: string, _encodedHash: string): Promise<boolean> =>
      options?.passwordMatches ?? true,
  );
  const passwordVerifier: PasswordVerifier = { verify };
  const hashPassword = jest.fn(async (_password: string): Promise<string> => 'replacement-hash');
  const changedAt = new Date('2026-08-17T13:30:00.000Z');

  return {
    repository,
    verify,
    hashPassword,
    changedAt,
    service: new ChangePasswordService(
      repository,
      passwordVerifier,
      hashPassword,
      () => changedAt,
    ),
  };
}

describe('ChangePasswordService', () => {
  it('rejects a new password shorter than eight UTF-8 bytes before repository access', async () => {
    const harness = createHarness();

    await expect(
      harness.service.changePassword(principal, {
        currentPassword: 'current-password',
        newPassword: 'short',
        confirmPassword: 'short',
      }),
    ).rejects.toBeInstanceOf(ChangePasswordValidationError);

    expect(harness.repository.readCredential).not.toHaveBeenCalled();
  });

  it('rejects an incorrect current password without hashing or updating', async () => {
    const harness = createHarness({ passwordMatches: false });

    await expect(
      harness.service.changePassword(principal, {
        currentPassword: 'wrong-password',
        newPassword: 'new-password-123',
        confirmPassword: 'new-password-123',
      }),
    ).rejects.toBeInstanceOf(ChangePasswordUnauthorizedError);

    expect(harness.hashPassword).not.toHaveBeenCalled();
    expect(harness.repository.replacePasswordAndRevokeSessions).not.toHaveBeenCalled();
  });

  it('hashes the new password and requests transactional credential rotation plus session revocation', async () => {
    const harness = createHarness();

    await expect(
      harness.service.changePassword(principal, {
        currentPassword: 'current-password',
        newPassword: 'new-password-123',
        confirmPassword: 'new-password-123',
      }),
    ).resolves.toBeUndefined();

    expect(harness.repository.readCredential).toHaveBeenCalledWith(principal.userId);
    expect(harness.verify).toHaveBeenCalledWith('current-password', 'persisted-scrypt-hash');
    expect(harness.hashPassword).toHaveBeenCalledWith('new-password-123');
    expect(harness.repository.replacePasswordAndRevokeSessions).toHaveBeenCalledWith({
      userId: principal.userId,
      expectedCredentialRevision: 4,
      passwordHash: 'replacement-hash',
      changedAt: harness.changedAt,
    });
  });

  it('fails closed when the credential revision changed concurrently', async () => {
    const harness = createHarness({ updateResult: 'STALE' });

    await expect(
      harness.service.changePassword(principal, {
        currentPassword: 'current-password',
        newPassword: 'new-password-123',
        confirmPassword: 'new-password-123',
      }),
    ).rejects.toBeInstanceOf(ChangePasswordConflictError);
  });
});
