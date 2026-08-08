import { revokeActiveUserSessionByTokenHash } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type { LogoutRepository } from '../application/logout.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleLogoutRepository implements LogoutRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async revokeActiveSessionByTokenHash(tokenHash: string, revokedAt: Date): Promise<void> {
    await revokeActiveUserSessionByTokenHash(this.databaseService.database, tokenHash, revokedAt);
  }
}
