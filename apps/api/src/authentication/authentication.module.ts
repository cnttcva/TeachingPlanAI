import { Module } from '@nestjs/common';

import { DatabaseModule } from '../infrastructure/database/database.module';
import { ChangePasswordService } from './application/change-password.service';
import { LoginService } from './application/login.service';
import { LogoutService } from './application/logout.service';
import { SessionResolverService } from './application/session-resolver.service';
import { DrizzleChangePasswordRepository } from './infrastructure/drizzle-change-password.repository';
import { DrizzleLoginRepository } from './infrastructure/drizzle-login.repository';
import { DrizzleLogoutRepository } from './infrastructure/drizzle-logout.repository';
import { DrizzleSessionRepository } from './infrastructure/drizzle-session.repository';
import { SecurityPasswordVerifier } from './infrastructure/security-password-verifier';
import { SecuritySessionTokenGenerator } from './infrastructure/security-session-token-generator';
import { SecuritySessionTokenHasher } from './infrastructure/security-session-token-hasher';
import { AuthenticationController } from './presentation/authentication.controller';
import { SessionAuthenticationGuard } from './presentation/session-authentication.guard';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthenticationController],
  providers: [
    DrizzleChangePasswordRepository,
    DrizzleLoginRepository,
    DrizzleLogoutRepository,
    DrizzleSessionRepository,
    SecurityPasswordVerifier,
    SecuritySessionTokenGenerator,
    SecuritySessionTokenHasher,
    SessionAuthenticationGuard,
    {
      provide: ChangePasswordService,
      inject: [DrizzleChangePasswordRepository, SecurityPasswordVerifier],
      useFactory: (
        repository: DrizzleChangePasswordRepository,
        passwordVerifier: SecurityPasswordVerifier,
      ): ChangePasswordService => new ChangePasswordService(repository, passwordVerifier),
    },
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
    {
      provide: LogoutService,
      inject: [DrizzleLogoutRepository, SecuritySessionTokenHasher],
      useFactory: (
        repository: DrizzleLogoutRepository,
        tokenHasher: SecuritySessionTokenHasher,
      ): LogoutService => new LogoutService(repository, tokenHasher),
    },
  ],
  exports: [LoginService, LogoutService, SessionResolverService, SessionAuthenticationGuard],
})
export class AuthenticationModule {}
