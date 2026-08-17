import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { CurrentContextService } from '../current-context/application/current-context.service';
import { CurrentContextModule } from '../current-context/current-context.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { SchoolAdministrationService } from './application/school-administration.service';
import { DrizzleSchoolAdministrationRepository } from './infrastructure/drizzle-school-administration.repository';
import { SchoolAdministrationController } from './presentation/school-administration.controller';

@Module({
  imports: [AuthenticationModule, CurrentContextModule, DatabaseModule],
  controllers: [SchoolAdministrationController],
  providers: [
    DrizzleSchoolAdministrationRepository,
    {
      provide: SchoolAdministrationService,
      inject: [DrizzleSchoolAdministrationRepository, CurrentContextService],
      useFactory: (
        repository: DrizzleSchoolAdministrationRepository,
        currentContextService: CurrentContextService,
      ): SchoolAdministrationService =>
        new SchoolAdministrationService(repository, currentContextService),
    },
  ],
})
export class AdministrationModule {}