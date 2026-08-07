export interface LoginCandidate {
  readonly userId: string;
  readonly userStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

  readonly passwordHash: string;
  readonly credentialStatus: 'ACTIVE' | 'RESET_REQUIRED' | 'DISABLED';

  readonly schoolUnitId: string;
  readonly schoolUnitStatus: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

  readonly schoolUnitMembershipId: string;
  readonly membershipStatus: 'ACTIVE' | 'SUSPENDED' | 'ENDED';
  readonly membershipEndedAt: Date | null;
}

export interface CreateLoginSessionInput {
  readonly schoolUnitMembershipId: string;
  readonly tokenHash: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
}

export interface LoginRepository {
  findLoginCandidate(
    normalizedEmail: string,
    schoolUnitCode: string,
  ): Promise<LoginCandidate | null>;

  createSession(input: CreateLoginSessionInput): Promise<void>;
}
