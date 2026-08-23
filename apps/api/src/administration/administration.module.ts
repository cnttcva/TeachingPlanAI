import { parseApiEnvironment } from '@teaching-plan-ai/configuration';
import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { CurrentContextService } from '../current-context/application/current-context.service';
import { CurrentContextModule } from '../current-context/current-context.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { SchoolAiConfigurationService } from './application/school-ai-configuration.service';
import { SchoolAdministrationMemberImportService } from './application/school-administration-member-import.service';
import { SchoolAdministrationService } from './application/school-administration.service';
import { DrizzleSchoolAiConfigurationRepository } from './infrastructure/drizzle-school-ai-configuration.repository';
import { DrizzleSchoolAdministrationRepository } from './infrastructure/drizzle-school-administration.repository';
import { SchoolAiConfigurationController } from './presentation/school-ai-configuration.controller';
import { SchoolAdministrationController } from './presentation/school-administration.controller';
import { SchoolAdministrationMemberImportController } from './presentation/school-administration-member-import.controller';

@Module({
  imports: [
    AuthenticationModule,
    CurrentContextModule,
    DatabaseModule,
  ],
  controllers: [
    SchoolAdministrationController,
    SchoolAdministrationMemberImportController,
    SchoolAiConfigurationController,
  ],
  providers: [
    DrizzleSchoolAdministrationRepository,
    DrizzleSchoolAiConfigurationRepository,
    {
      provide: SchoolAdministrationService,
      inject: [
        DrizzleSchoolAdministrationRepository,
        CurrentContextService,
      ],
      useFactory: (
        repository: DrizzleSchoolAdministrationRepository,
        currentContextService: CurrentContextService,
      ): SchoolAdministrationService =>
        new SchoolAdministrationService(
          repository,
          currentContextService,
        ),
    },
    {
      provide: SchoolAdministrationMemberImportService,
      inject: [
        DrizzleSchoolAdministrationRepository,
        CurrentContextService,
      ],
      useFactory: (
        repository: DrizzleSchoolAdministrationRepository,
        currentContextService: CurrentContextService,
      ): SchoolAdministrationMemberImportService =>
        new SchoolAdministrationMemberImportService(
          repository,
          currentContextService,
        ),
    },
    {
      provide: SchoolAiConfigurationService,
      inject: [
        DrizzleSchoolAiConfigurationRepository,
        CurrentContextService,
      ],
      useFactory: (
        repository: DrizzleSchoolAiConfigurationRepository,
        currentContextService: CurrentContextService,
      ): SchoolAiConfigurationService => {
        const environment =
          parseApiEnvironment(process.env);

        return new SchoolAiConfigurationService(
          repository,
          currentContextService,
          environment.AI_CREDENTIAL_ENCRYPTION_KEY,
        );
      },
    },
  ],
})
export class AdministrationModule {}