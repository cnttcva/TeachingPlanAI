export interface ChangePasswordCredential {
  readonly passwordHash: string;
  readonly passwordAlgorithm: 'SCRYPT';
  readonly status: 'ACTIVE' | 'RESET_REQUIRED' | 'DISABLED';
  readonly revision: number;
}

export interface ReplacePasswordAndRevokeSessionsInput {
  readonly userId: string;
  readonly expectedCredentialRevision: number;
  readonly passwordHash: string;
  readonly changedAt: Date;
}

export type ReplacePasswordAndRevokeSessionsResult = 'UPDATED' | 'NOT_FOUND' | 'STALE';

export interface ChangePasswordRepository {
  readCredential(userId: string): Promise<ChangePasswordCredential | null>;

  replacePasswordAndRevokeSessions(
    input: ReplacePasswordAndRevokeSessionsInput,
  ): Promise<ReplacePasswordAndRevokeSessionsResult>;
}
