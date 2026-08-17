import {
  changeUserPasswordAndRevokeSessions,
  readUserPasswordCredential,
} from '@teaching-plan-ai/database';
import { Injectable } from '@nestjs/common';

import type {
  ChangePasswordCredential,
  ChangePasswordRepository,
  ReplacePasswordAndRevokeSessionsInput,
  ReplacePasswordAndRevokeSessionsResult,
} from '../application/change-password.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class DrizzleChangePasswordRepository implements ChangePasswordRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async readCredential(userId: string): Promise<ChangePasswordCredential | null> {
    return await readUserPasswordCredential(this.databaseService.database, userId);
  }

  async replacePasswordAndRevokeSessions(
    input: ReplacePasswordAndRevokeSessionsInput,
  ): Promise<ReplacePasswordAndRevokeSessionsResult> {
    const result = await changeUserPasswordAndRevokeSessions(this.databaseService.database, input);

    return result.status;
  }
}
