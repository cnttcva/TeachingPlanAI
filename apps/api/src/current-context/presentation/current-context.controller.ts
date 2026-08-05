import { Controller, Get, NotFoundException } from '@nestjs/common';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS dependency injection requires the runtime class.
import {
  CurrentContextNotFoundError,
  CurrentContextService,
} from '../application/current-context.service';
import type { CurrentContext } from '../application/current-context.types';

@Controller('current-context')
export class CurrentContextController {
  constructor(private readonly currentContextService: CurrentContextService) {}

  @Get()
  async getCurrentContext(): Promise<CurrentContext> {
    try {
      return await this.currentContextService.getCurrentContext();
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
