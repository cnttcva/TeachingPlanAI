import { readSessionAuthenticationRecordByTokenHash } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  SessionAuthenticationRecord,
  SessionRepository,
} from '../application/session.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleSessionRepository implements SessionRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findAuthenticationRecordByTokenHash(
    tokenHash: string,
  ): Promise<SessionAuthenticationRecord | null> {
    const readModel = await readSessionAuthenticationRecordByTokenHash(
      this.databaseService.database,
      tokenHash,
    );

    if (readModel === null) {
      return null;
    }

    return {
      sessionId: readModel.sessionId,
      sessionStatus: readModel.sessionStatus,
      revokedAt: readModel.revokedAt,
      expiresAt: readModel.expiresAt,

      userId: readModel.userId,
      userStatus: readModel.userStatus,

      schoolUnitMembershipId: readModel.schoolUnitMembershipId,
      membershipStatus: readModel.membershipStatus,
      membershipEndedAt: readModel.membershipEndedAt,

      schoolUnitId: readModel.schoolUnitId,
      schoolUnitStatus: readModel.schoolUnitStatus,
    };
  }
}
