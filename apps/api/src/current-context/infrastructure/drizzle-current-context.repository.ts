import { readCurrentContext } from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  CurrentContextIdentity,
  CurrentContextRepository,
} from '../application/current-context.repository-port';
import type { CurrentContext } from '../application/current-context.types';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleCurrentContextRepository implements CurrentContextRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findCurrentContextForIdentity(
    identity: CurrentContextIdentity,
  ): Promise<CurrentContext | null> {
    const readModel = await readCurrentContext(this.databaseService.database, {
      schoolUnitMembershipId: identity.schoolUnitMembershipId,
      userId: identity.userId,
      schoolUnitId: identity.schoolUnitId,
    });

    if (readModel === null) {
      return null;
    }

    return {
      schoolUnit: {
        id: readModel.schoolUnit.id,
        code: readModel.schoolUnit.code,
        name: readModel.schoolUnit.name,
        status: readModel.schoolUnit.status,
      },
      user: {
        id: readModel.user.id,
        email: readModel.user.email,
        displayName: readModel.user.displayName,
        status: readModel.user.status,
      },
      membership: {
        id: readModel.membership.id,
        status: readModel.membership.status,
        joinedAt: readModel.membership.joinedAt.toISOString(),
      },
      roles: readModel.roles.map((role) => ({
        id: role.id,
        code: role.code,
        name: role.name,
        status: role.status,
      })),
    };
  }
}
