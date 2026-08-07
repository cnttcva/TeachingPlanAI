import type { SessionAuthenticationRecord, SessionRepository } from './session.repository-port';
import {
  AuthenticationForbiddenError,
  AuthenticationUnauthorizedError,
  SessionResolverService,
} from './session-resolver.service';
import type { SessionTokenHasher } from './session-token-hasher-port';

describe('SessionResolverService', () => {
  const now = new Date('2026-08-07T10:00:00.000Z');
  const tokenHash = 'a'.repeat(64);

  const validRecord: SessionAuthenticationRecord = {
    sessionId: 'session-1',
    sessionStatus: 'ACTIVE',
    revokedAt: null,
    expiresAt: new Date('2026-08-07T11:00:00.000Z'),

    userId: 'user-1',
    userStatus: 'ACTIVE',

    schoolUnitMembershipId: 'membership-1',
    membershipStatus: 'ACTIVE',
    membershipEndedAt: null,

    schoolUnitId: 'school-1',
    schoolUnitStatus: 'ACTIVE',
  };

  function createService(
    record: SessionAuthenticationRecord | null,
    hashedToken: string | null = tokenHash,
  ) {
    const findAuthenticationRecordByTokenHash = jest.fn(
      async (_tokenHash: string): Promise<SessionAuthenticationRecord | null> => record,
    );

    const hash = jest.fn((_token: string): string | null => hashedToken);

    const repository: SessionRepository = {
      findAuthenticationRecordByTokenHash,
    };

    const tokenHasher: SessionTokenHasher = {
      hash,
    };

    return {
      service: new SessionResolverService(repository, tokenHasher, () => now),
      findAuthenticationRecordByTokenHash,
      hash,
    };
  }

  it('resolves an authenticated principal from a valid session', async () => {
    const { service, findAuthenticationRecordByTokenHash, hash } = createService(validRecord);

    await expect(service.resolve('opaque-token')).resolves.toEqual({
      sessionId: 'session-1',
      userId: 'user-1',
      schoolUnitMembershipId: 'membership-1',
      schoolUnitId: 'school-1',
    });

    expect(hash).toHaveBeenCalledWith('opaque-token');
    expect(findAuthenticationRecordByTokenHash).toHaveBeenCalledWith(tokenHash);
  });

  it('rejects a malformed opaque token before repository access', async () => {
    const { service, findAuthenticationRecordByTokenHash } = createService(validRecord, null);

    await expect(service.resolve('invalid-token')).rejects.toBeInstanceOf(
      AuthenticationUnauthorizedError,
    );

    expect(findAuthenticationRecordByTokenHash).not.toHaveBeenCalled();
  });

  it('rejects a token that does not resolve to a session', async () => {
    const { service } = createService(null);

    await expect(service.resolve('opaque-token')).rejects.toBeInstanceOf(
      AuthenticationUnauthorizedError,
    );
  });

  it('rejects a revoked session', async () => {
    const { service } = createService({
      ...validRecord,
      sessionStatus: 'REVOKED',
      revokedAt: new Date('2026-08-07T09:30:00.000Z'),
    });

    await expect(service.resolve('opaque-token')).rejects.toBeInstanceOf(
      AuthenticationUnauthorizedError,
    );
  });

  it('rejects a session whose absolute expiry has been reached', async () => {
    const { service } = createService({
      ...validRecord,
      expiresAt: new Date('2026-08-07T10:00:00.000Z'),
    });

    await expect(service.resolve('opaque-token')).rejects.toBeInstanceOf(
      AuthenticationUnauthorizedError,
    );
  });

  it('forbids an inactive user', async () => {
    const { service } = createService({
      ...validRecord,
      userStatus: 'SUSPENDED',
    });

    await expect(service.resolve('opaque-token')).rejects.toBeInstanceOf(
      AuthenticationForbiddenError,
    );
  });

  it('forbids an inactive or ended membership', async () => {
    const { service } = createService({
      ...validRecord,
      membershipStatus: 'ENDED',
      membershipEndedAt: new Date('2026-08-07T09:00:00.000Z'),
    });

    await expect(service.resolve('opaque-token')).rejects.toBeInstanceOf(
      AuthenticationForbiddenError,
    );
  });

  it('forbids an inactive school unit', async () => {
    const { service } = createService({
      ...validRecord,
      schoolUnitStatus: 'SUSPENDED',
    });

    await expect(service.resolve('opaque-token')).rejects.toBeInstanceOf(
      AuthenticationForbiddenError,
    );
  });
});
