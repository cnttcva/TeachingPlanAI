import { readDevelopmentCurrentContext } from '@teaching-plan-ai/database';
import { parseApiEnvironment } from '@teaching-plan-ai/configuration';
import { Injectable } from '@nestjs/common';

import type { CurrentContextRepository } from '../application/current-context.repository-port';
import type { CurrentContext } from '../application/current-context.types';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleCurrentContextRepository implements CurrentContextRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findCurrentContext(): Promise<CurrentContext | null> {
    const environment = parseApiEnvironment(process.env);

    if (environment.NODE_ENV !== 'development') {
      return null;
    }

    const readModel = await readDevelopmentCurrentContext(this.databaseService.database);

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
