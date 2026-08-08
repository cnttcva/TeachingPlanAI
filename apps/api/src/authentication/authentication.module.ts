import { Module } from '@nestjs/common';

import { DatabaseModule } from '../infrastructure/database/database.module';
import { LoginService } from './application/login.service';
import { SessionResolverService } from './application/session-resolver.service';
import { DrizzleLoginRepository } from './infrastructure/drizzle-login.repository';
import { DrizzleSessionRepository } from './infrastructure/drizzle-session.repository';
import { SecurityPasswordVerifier } from './infrastructure/security-password-verifier';
import { SecuritySessionTokenGenerator } from './infrastructure/security-session-token-generator';
import { SecuritySessionTokenHasher } from './infrastructure/security-session-token-hasher';

@Module({
  imports: [DatabaseModule],
  providers: [
    DrizzleLoginRepository,
    DrizzleSessionRepository,
    SecurityPasswordVerifier,
    SecuritySessionTokenGenerator,
    SecuritySessionTokenHasher,
    {
      provide: SessionResolverService,
      inject: [DrizzleSessionRepository, SecuritySessionTokenHasher],
      useFactory: (
        repository: DrizzleSessionRepository,
        tokenHasher: SecuritySessionTokenHasher,
      ): SessionResolverService => new SessionResolverService(repository, tokenHasher),
    },
    {
      provide: LoginService,
      inject: [
        DrizzleLoginRepository,
        SecurityPasswordVerifier,
        SecuritySessionTokenGenerator,
        SecuritySessionTokenHasher,
      ],
      useFactory: (
        repository: DrizzleLoginRepository,
        passwordVerifier: SecurityPasswordVerifier,
        tokenGenerator: SecuritySessionTokenGenerator,
        tokenHasher: SecuritySessionTokenHasher,
      ): LoginService =>
        new LoginService(repository, passwordVerifier, tokenGenerator, tokenHasher),
    },
  ],
  exports: [LoginService, SessionResolverService],
})
export class AuthenticationModule {}
