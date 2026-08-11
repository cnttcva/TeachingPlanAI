import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { DatabaseService } from '../infrastructure/database/database.service';
import { Pl3EducationPlanExportService } from './application/pl3-education-plan-export.service';
import { DocxPl3EducationPlanDocumentRenderer } from './infrastructure/docx-pl3-education-plan-document-renderer';
import { DrizzlePl3EducationPlanExportRepository } from './infrastructure/drizzle-pl3-education-plan-export.repository';
import { Pl3EducationPlanExportController } from './presentation/pl3-education-plan-export.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [Pl3EducationPlanExportController],
  providers: [
    {
      provide: DrizzlePl3EducationPlanExportRepository,
      inject: [DatabaseService],
      useFactory: (databaseService: DatabaseService): DrizzlePl3EducationPlanExportRepository =>
        new DrizzlePl3EducationPlanExportRepository(databaseService),
    },
    {
      provide: Pl3EducationPlanExportService,
      inject: [DrizzlePl3EducationPlanExportRepository],
      useFactory: (
        repository: DrizzlePl3EducationPlanExportRepository,
      ): Pl3EducationPlanExportService => new Pl3EducationPlanExportService(repository),
    },
    {
      provide: DocxPl3EducationPlanDocumentRenderer,
      useFactory: (): DocxPl3EducationPlanDocumentRenderer =>
        new DocxPl3EducationPlanDocumentRenderer(),
    },
  ],
})
export class EducationPlanExportsModule {}
