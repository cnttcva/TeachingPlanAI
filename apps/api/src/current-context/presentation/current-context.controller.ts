import { Controller, Get, NotFoundException, Req, UseGuards } from '@nestjs/common';

import type { CurrentContextIdentity } from '../application/current-context.repository-port';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  CurrentContextNotFoundError,
  CurrentContextService,
} from '../application/current-context.service';
import type { CurrentContext } from '../application/current-context.types';
import type { AuthenticatedRequest } from '../../authentication/presentation/session-authentication.guard';
import { SessionAuthenticationGuard } from '../../authentication/presentation/session-authentication.guard';

@Controller('current-context')
@UseGuards(SessionAuthenticationGuard)
export class CurrentContextController {
  constructor(private readonly currentContextService: CurrentContextService) {}

  @Get()
  async getCurrentContext(@Req() request: AuthenticatedRequest): Promise<CurrentContext> {
    const principal = request.authenticatedPrincipal;

    const identity: CurrentContextIdentity = {
      schoolUnitMembershipId: principal.schoolUnitMembershipId,
      userId: principal.userId,
      schoolUnitId: principal.schoolUnitId,
    };

    try {
      return await this.currentContextService.getCurrentContextForIdentity(identity);
    } catch (error: unknown) {
      if (error instanceof CurrentContextNotFoundError) {
        throw new NotFoundException({
          code: 'CURRENT_CONTEXT_NOT_FOUND',
          message: error.message,
        });
      }

      throw error;
    }
  }
}
