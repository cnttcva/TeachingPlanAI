import type { LogoutRepository } from './logout.repository-port';
import type { SessionTokenHasher } from './session-token-hasher-port';

export class LogoutService {
  constructor(
    private readonly logoutRepository: LogoutRepository,
    private readonly sessionTokenHasher: SessionTokenHasher,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async logout(sessionToken: string): Promise<void> {
    const tokenHash = this.sessionTokenHasher.hash(sessionToken);

    /*
     * Logout deliberately does not distinguish malformed, nonexistent,
     * or already-revoked sessions. All of them are successful no-op outcomes.
     */
    if (tokenHash === null) {
      return;
    }

    await this.logoutRepository.revokeActiveSessionByTokenHash(tokenHash, this.now());
  }
}
