export interface SessionAuthenticationRecord {
  readonly sessionId: string;
  readonly sessionStatus: 'ACTIVE' | 'REVOKED';
  readonly revokedAt: Date | null;
  readonly expiresAt: Date;

  readonly userId: string;
  readonly userStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

  readonly schoolUnitMembershipId: string;
  readonly membershipStatus: 'ACTIVE' | 'SUSPENDED' | 'ENDED';
  readonly membershipEndedAt: Date | null;

  readonly schoolUnitId: string;
  readonly schoolUnitStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
}

export interface SessionRepository {
  findAuthenticationRecordByTokenHash(
    tokenHash: string,
  ): Promise<SessionAuthenticationRecord | null>;
}
