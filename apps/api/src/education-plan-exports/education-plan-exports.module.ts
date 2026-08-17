import { Module } from '@nestjs/common';

import { AuthenticationModule } from '../authentication/authentication.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { DatabaseService } from '../infrastructure/database/database.service';
import { Pl1SubjectGroupPlanExportService } from './application/pl1-subject-group-plan-export.service';
import { Pl3EducationPlanExportService } from './application/pl3-education-plan-export.service';
import { DocxPl1SubjectGroupPlanDocumentRenderer } from './infrastructure/docx-pl1-subject-group-plan-document-renderer';
import { DocxPl3EducationPlanDocumentRenderer } from './infrastructure/docx-pl3-education-plan-document-renderer';
import { DrizzlePl1SubjectGroupPlanExportRepository } from './infrastructure/drizzle-pl1-subject-group-plan-export.repository';
import { DrizzlePl3EducationPlanExportRepository } from './infrastructure/drizzle-pl3-education-plan-export.repository';
import { Pl1SubjectGroupPlanExportController } from './presentation/pl1-subject-group-plan-export.controller';
import { Pl3EducationPlanExportController } from './presentation/pl3-education-plan-export.controller';

@Module({
  imports: [AuthenticationModule, DatabaseModule],
  controllers: [
    Pl3EducationPlanExportController,
    Pl1SubjectGroupPlanExportController,
  ],
  providers: [
    {
      provide: DrizzlePl1SubjectGroupPlanExportRepository,
      inject: [DatabaseService],
      useFactory: (
        databaseService: DatabaseService,
      ): DrizzlePl1SubjectGroupPlanExportRepository =>
        new DrizzlePl1SubjectGroupPlanExportRepository(databaseService),
    },
    {
      provide: Pl1SubjectGroupPlanExportService,
      inject: [DrizzlePl1SubjectGroupPlanExportRepository],
      useFactory: (
        repository: DrizzlePl1SubjectGroupPlanExportRepository,
      ): Pl1SubjectGroupPlanExportService =>
        new Pl1SubjectGroupPlanExportService(repository),
    },
    {
      provide: DocxPl1SubjectGroupPlanDocumentRenderer,
      useFactory: (): DocxPl1SubjectGroupPlanDocumentRenderer =>
        new DocxPl1SubjectGroupPlanDocumentRenderer(),
    },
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
