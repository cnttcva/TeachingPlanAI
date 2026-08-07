import type { AuthenticatedPrincipal } from './authenticated-principal';
import type { SessionAuthenticationRecord, SessionRepository } from './session.repository-port';
import type { SessionTokenHasher } from './session-token-hasher-port';

export class AuthenticationUnauthorizedError extends Error {
  constructor() {
    super('Authentication is required.');
    this.name = 'AuthenticationUnauthorizedError';
  }
}

export class AuthenticationForbiddenError extends Error {
  constructor() {
    super('Authenticated principal is not allowed to access the application.');
    this.name = 'AuthenticationForbiddenError';
  }
}

function isSessionUnauthorized(record: SessionAuthenticationRecord, now: Date): boolean {
  return (
    record.sessionStatus !== 'ACTIVE' ||
    record.revokedAt !== null ||
    record.expiresAt.getTime() <= now.getTime()
  );
}

function isPrincipalForbidden(record: SessionAuthenticationRecord): boolean {
  return (
    record.userStatus !== 'ACTIVE' ||
    record.membershipStatus !== 'ACTIVE' ||
    record.membershipEndedAt !== null ||
    record.schoolUnitStatus !== 'ACTIVE'
  );
}

export class SessionResolverService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly sessionTokenHasher: SessionTokenHasher,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async resolve(token: string): Promise<AuthenticatedPrincipal> {
    const tokenHash = this.sessionTokenHasher.hash(token);

    if (tokenHash === null) {
      throw new AuthenticationUnauthorizedError();
    }

    const record = await this.sessionRepository.findAuthenticationRecordByTokenHash(tokenHash);

    if (record === null) {
      throw new AuthenticationUnauthorizedError();
    }

    const currentTime = this.now();

    if (isSessionUnauthorized(record, currentTime)) {
      throw new AuthenticationUnauthorizedError();
    }

    if (isPrincipalForbidden(record)) {
      throw new AuthenticationForbiddenError();
    }

    return {
      sessionId: record.sessionId,
      userId: record.userId,
      schoolUnitMembershipId: record.schoolUnitMembershipId,
      schoolUnitId: record.schoolUnitId,
    };
  }
}
