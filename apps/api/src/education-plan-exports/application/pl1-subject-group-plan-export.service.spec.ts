import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  Pl1SubjectGroupPlanExportRepository,
  Pl1SubjectGroupPlanExportSource,
} from './pl1-subject-group-plan-export.repository-port';
import {
  Pl1SubjectGroupPlanExportForbiddenError,
  Pl1SubjectGroupPlanExportInvalidStateError,
  Pl1SubjectGroupPlanExportNotFinalizedError,
  Pl1SubjectGroupPlanExportNotFoundError,
  Pl1SubjectGroupPlanExportService,
} from './pl1-subject-group-plan-export.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const subjectGroupPlanId =
  '20000000-0000-4000-8000-000000000001';

const source: Pl1SubjectGroupPlanExportSource = {
  schoolName: 'Trường THCS Chu Văn An',
  subjectGroupName: 'Tổ Toán - Tin',
  actorRoleCodes: ['SUBJECT_GROUP_LEADER'],
  plan: {
    academicYear: '2026-2027',
    status: 'FINALIZED',
    revision: 4,
    finalizedAt: '2026-08-17T06:00:00.000Z',
    structuredContent: {
      schemaVersion: 'PL1/v1',
      documents: [
        {
          subjectName: 'Tin học',
          gradeLevel: 6,
          situation: {
            classCount: 4,
            studentCount: 160,
            electiveStudentCount: null,
            teachingStaff: {
              teacherCount: 2,
              collegeCount: 0,
              universityCount: 2,
              postgraduateCount: 0,
              professionalStandard: {
                good: 2,
                fair: 0,
                satisfactory: 0,
                unsatisfactory: 0,
              },
            },
            equipment: [],
            facilities: [],
          },
          distribution: [
            {
              lessonName: 'Thông tin và dữ liệu',
              periods: 2,
              requirements: [
                'Phân biệt được thông tin và dữ liệu.',
              ],
            },
          ],
          electiveTopics: [],
          periodicAssessments: [],
          otherContents: [],
        },
      ],
    },
  },
};

function createHarness(
  value: Pl1SubjectGroupPlanExportSource | null = source,
) {
  const readSource = jest.fn().mockResolvedValue(value);
  const repository: Pl1SubjectGroupPlanExportRepository = {
    readSource,
  };

  return {
    service: new Pl1SubjectGroupPlanExportService(repository),
    readSource,
  };
}

describe('Pl1SubjectGroupPlanExportService', () => {
  it('builds PL I only from the persisted finalized source', async () => {
    const harness = createHarness();

    await expect(
      harness.service.buildDocument(principal, subjectGroupPlanId),
    ).resolves.toEqual({
      schoolName: source.schoolName,
      subjectGroupName: source.subjectGroupName,
      academicYear: source.plan.academicYear,
      documents: source.plan.structuredContent?.documents,
    });

    expect(harness.readSource).toHaveBeenCalledWith({
      subjectGroupPlanId,
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      userId: principal.userId,
    });
    expect(harness.readSource).toHaveBeenCalledTimes(1);
  });

  it('requires FINALIZED state', async () => {
    const harness = createHarness({
      ...source,
      plan: {
        ...source.plan,
        status: 'DRAFT',
        finalizedAt: null,
      },
    });

    await expect(
      harness.service.buildDocument(principal, subjectGroupPlanId),
    ).rejects.toBeInstanceOf(
      Pl1SubjectGroupPlanExportNotFinalizedError,
    );
  });

  it('requires active SUBJECT_GROUP_LEADER role', async () => {
    const harness = createHarness({
      ...source,
      actorRoleCodes: ['TEACHER'],
    });

    await expect(
      harness.service.buildDocument(principal, subjectGroupPlanId),
    ).rejects.toBeInstanceOf(
      Pl1SubjectGroupPlanExportForbiddenError,
    );
  });

  it('fails closed when persisted PL1/v1 content is malformed', async () => {
    const malformed = {
      ...source,
      plan: {
        ...source.plan,
        structuredContent: {
          schemaVersion: 'PL1/v1',
          documents: [],
        },
      },
    } as Pl1SubjectGroupPlanExportSource;

    const harness = createHarness(malformed);

    await expect(
      harness.service.buildDocument(principal, subjectGroupPlanId),
    ).rejects.toBeInstanceOf(
      Pl1SubjectGroupPlanExportInvalidStateError,
    );
  });

  it('does not query the repository for a malformed id', async () => {
    const harness = createHarness();

    await expect(
      harness.service.buildDocument(principal, 'not-a-uuid'),
    ).rejects.toBeInstanceOf(
      Pl1SubjectGroupPlanExportNotFoundError,
    );

    expect(harness.readSource).not.toHaveBeenCalled();
  });
});
