export interface LogoutRepository {
  /**
   * Revoke a session only when it is currently ACTIVE.
   *
   * The operation is intentionally idempotent:
   * - nonexistent token hash => no change
   * - already REVOKED session => no change
   * - ACTIVE session => revoke exactly once
   */
  revokeActiveSessionByTokenHash(tokenHash: string, revokedAt: Date): Promise<void>;
}
