import { Module } from '@nestjs/common';

import { DatabaseModule } from '../infrastructure/database/database.module';
import { SessionResolverService } from './application/session-resolver.service';
import { DrizzleSessionRepository } from './infrastructure/drizzle-session.repository';
import { SecuritySessionTokenHasher } from './infrastructure/security-session-token-hasher';

@Module({
  imports: [DatabaseModule],
  providers: [
    DrizzleSessionRepository,
    SecuritySessionTokenHasher,
    {
      provide: SessionResolverService,
      inject: [DrizzleSessionRepository, SecuritySessionTokenHasher],
      useFactory: (
        repository: DrizzleSessionRepository,
        tokenHasher: SecuritySessionTokenHasher,
      ): SessionResolverService => new SessionResolverService(repository, tokenHasher),
    },
  ],
  exports: [SessionResolverService],
})
export class AuthenticationModule {}
