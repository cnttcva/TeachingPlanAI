import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { CurrentContextService } from './application/current-context.service';
import { DrizzleCurrentContextRepository } from './infrastructure/drizzle-current-context.repository';
import { CurrentContextController } from './presentation/current-context.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [CurrentContextController],
  providers: [
    DrizzleCurrentContextRepository,
    {
      provide: CurrentContextService,
      inject: [DrizzleCurrentContextRepository],
      useFactory: (repository: DrizzleCurrentContextRepository): CurrentContextService =>
        new CurrentContextService(repository),
    },
  ],
  exports: [CurrentContextService],
})
export class CurrentContextModule {}
