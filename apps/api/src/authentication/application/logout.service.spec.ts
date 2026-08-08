import type { LogoutRepository } from './logout.repository-port';
import { LogoutService } from './logout.service';
import type { SessionTokenHasher } from './session-token-hasher-port';

describe('LogoutService', () => {
  const now = new Date('2026-08-08T01:00:00.000Z');
  const sessionToken = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  const tokenHash = 'a'.repeat(64);

  function createService(options?: {
    readonly hashedToken?: string | null;
    readonly repositoryError?: Error;
  }) {
    const hashedToken = options?.hashedToken === undefined ? tokenHash : options.hashedToken;

    const hash = jest.fn((_token: string): string | null => hashedToken);

    const revokeActiveSessionByTokenHash = jest.fn(
      async (_tokenHash: string, _revokedAt: Date): Promise<void> => {
        if (options?.repositoryError) {
          throw options.repositoryError;
        }
      },
    );

    const repository: LogoutRepository = {
      revokeActiveSessionByTokenHash,
    };

    const tokenHasher: SessionTokenHasher = {
      hash,
    };

    return {
      service: new LogoutService(repository, tokenHasher, () => now),
      hash,
      revokeActiveSessionByTokenHash,
    };
  }

  it('revokes a valid session token hash at the current application time', async () => {
    const { service, hash, revokeActiveSessionByTokenHash } = createService();

    await expect(service.logout(sessionToken)).resolves.toBeUndefined();

    expect(hash).toHaveBeenCalledWith(sessionToken);

    expect(revokeActiveSessionByTokenHash).toHaveBeenCalledWith(tokenHash, now);

    expect(revokeActiveSessionByTokenHash).toHaveBeenCalledTimes(1);
  });

  it('treats an invalid opaque token as a successful no-op', async () => {
    const { service, hash, revokeActiveSessionByTokenHash } = createService({
      hashedToken: null,
    });

    await expect(service.logout('invalid-token')).resolves.toBeUndefined();

    expect(hash).toHaveBeenCalledWith('invalid-token');

    expect(revokeActiveSessionByTokenHash).not.toHaveBeenCalled();
  });

  it('does not require the repository to reveal whether a session existed', async () => {
    const { service, revokeActiveSessionByTokenHash } = createService();

    await expect(service.logout(sessionToken)).resolves.toBeUndefined();

    expect(revokeActiveSessionByTokenHash).toHaveBeenCalledTimes(1);
  });

  it('propagates infrastructure failures instead of reporting a false successful logout', async () => {
    const repositoryError = new Error('database unavailable');

    const { service } = createService({
      repositoryError,
    });

    await expect(service.logout(sessionToken)).rejects.toBe(repositoryError);
  });
});
