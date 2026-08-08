import { createUserSession, readLoginCandidate } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  CreateLoginSessionInput,
  LoginCandidate,
  LoginRepository,
} from '../application/login.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleLoginRepository implements LoginRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findLoginCandidate(
    normalizedEmail: string,
    schoolUnitCode: string,
  ): Promise<LoginCandidate | null> {
    const readModel = await readLoginCandidate(
      this.databaseService.database,
      normalizedEmail,
      schoolUnitCode,
    );

    if (readModel === null) {
      return null;
    }

    return {
      userId: readModel.userId,
      userStatus: readModel.userStatus,

      passwordHash: readModel.passwordHash,
      credentialStatus: readModel.credentialStatus,

      schoolUnitId: readModel.schoolUnitId,
      schoolUnitStatus: readModel.schoolUnitStatus,

      schoolUnitMembershipId: readModel.schoolUnitMembershipId,
      membershipStatus: readModel.membershipStatus,
      membershipEndedAt: readModel.membershipEndedAt,
    };
  }

  async createSession(input: CreateLoginSessionInput): Promise<void> {
    await createUserSession(this.databaseService.database, input);
  }
}
