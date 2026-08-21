import type {
  SubjectGroupPlanStructuredContent,
  SubjectGroupPlanStructuredContentSnapshot,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { SubjectGroupPlanRepository } from './subject-group-plan.repository-port';
import {
  SubjectGroupPlanConflictError,
  SubjectGroupPlanForbiddenError,
  SubjectGroupPlanService,
  SubjectGroupPlanValidationError,
} from './subject-group-plan.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const subjectGroupPlanId = '30000000-0000-4000-8000-000000000001';

const structuredContent: SubjectGroupPlanStructuredContent = {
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
          lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
          periods: 2,
          requirements: [],
        },
      ],
      electiveTopics: [],
      periodicAssessments: [],
      otherContents: [],
    },
  ],
};

const snapshot: SubjectGroupPlanStructuredContentSnapshot = {
  subjectGroupPlanId,
  planRevision: 2,
  planStatus: 'DRAFT',
  structuredContent,
};

function createHarness() {
  const readStructuredContent = jest.fn();
  const updateStructuredContent = jest.fn();

  const repository = {
    createDraft: jest.fn(),
    addSource: jest.fn(),
    readDetail: jest.fn(),
    readStructuredContent,
    updateStructuredContent,
  } as unknown as SubjectGroupPlanRepository;

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue({});

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  const now = new Date('2026-08-13T02:30:00.000Z');

  return {
    service: new SubjectGroupPlanService(repository, currentContextService, () => now),
    readStructuredContent,
    updateStructuredContent,
    requireAnyActiveRoleForIdentity,
    now,
  };
}

describe('SubjectGroupPlanService PL1/v1 structured content', () => {
  it('reads structured content through authenticated leader scope', async () => {
    const harness = createHarness();

    harness.readStructuredContent.mockResolvedValue(snapshot);

    await expect(
      harness.service.getStructuredContent(principal, subjectGroupPlanId),
    ).resolves.toEqual(snapshot);

    expect(harness.readStructuredContent).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId,
    });
  });

  it('normalizes and persists a valid PL1/v1 payload', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockResolvedValue({
      status: 'UPDATED',
      snapshot,
    });

    await harness.service.updateStructuredContent(principal, subjectGroupPlanId, {
      ...structuredContent,
      documents: [
        {
          ...structuredContent.documents[0],
          subjectName: '  Tin học  ',
          distribution: [
            {
              lessonName: '  Bài 1. Tìm kiếm thông tin trên Internet  ',
              periods: 2,
              requirements: [],
            },
          ],
        },
      ],
    });

    expect(harness.updateStructuredContent).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId,
      structuredContent,
      updatedAt: harness.now,
    });
  });

  it('rejects unsupported schema versions and extra fields', async () => {
    const harness = createHarness();

    await expect(
      harness.service.updateStructuredContent(principal, subjectGroupPlanId, {
        ...structuredContent,
        schemaVersion: 'PL1/v2',
      }),
    ).rejects.toBeInstanceOf(SubjectGroupPlanValidationError);

    await expect(
      harness.service.updateStructuredContent(principal, subjectGroupPlanId, {
        ...structuredContent,
        browserSelectedSchoolUnitId: 'malicious',
      }),
    ).rejects.toBeInstanceOf(SubjectGroupPlanValidationError);

    expect(harness.updateStructuredContent).not.toHaveBeenCalled();
  });

  it('rejects duplicate subject and grade documents', async () => {
    const harness = createHarness();
    const document = structuredContent.documents[0];

    await expect(
      harness.service.updateStructuredContent(principal, subjectGroupPlanId, {
        schemaVersion: 'PL1/v1',
        documents: [document, document],
      }),
    ).rejects.toBeInstanceOf(SubjectGroupPlanValidationError);

    expect(harness.updateStructuredContent).not.toHaveBeenCalled();
  });

  it('maps FINALIZED update refusal to PLAN_NOT_DRAFT conflict', async () => {
    const harness = createHarness();

    harness.updateStructuredContent.mockResolvedValue({
      status: 'PLAN_NOT_DRAFT',
    });

    await expect(
      harness.service.updateStructuredContent(principal, subjectGroupPlanId, structuredContent),
    ).rejects.toMatchObject({
      reason: 'PLAN_NOT_DRAFT',
    });

    await expect(
      harness.service.updateStructuredContent(principal, subjectGroupPlanId, structuredContent),
    ).rejects.toBeInstanceOf(SubjectGroupPlanConflictError);
  });

  it('requires active SUBJECT_GROUP_LEADER before repository access', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(
      harness.service.getStructuredContent(principal, subjectGroupPlanId),
    ).rejects.toBeInstanceOf(SubjectGroupPlanForbiddenError);

    expect(harness.readStructuredContent).not.toHaveBeenCalled();
  });

  it('rejects malformed plan id before authorization', async () => {
    const harness = createHarness();

    await expect(
      harness.service.getStructuredContent(principal, 'not-a-uuid'),
    ).rejects.toBeInstanceOf(SubjectGroupPlanValidationError);

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();
  });
  it('returns current-revision deterministic requirement suggestions without persisting them', async () => {
    const harness = createHarness();

    const document = structuredContent.documents[0];

    if (document === undefined) {
      throw new Error('Expected PL I document fixture.');
    }

    const transientContent: SubjectGroupPlanStructuredContent = {
      schemaVersion: 'PL1/v1',
      documents: [
        {
          ...document,
          distribution: [
            {
              lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
              periods: 2,
              requirements: [],
            },
            {
              lessonName: 'Bài 2. Đánh giá thông tin trên Internet',
              periods: 2,
              requirements: [],
            },
            {
              lessonName: 'Bài 3. Chia sẻ thông tin an toàn',
              periods: 2,
              requirements: [],
            },
            {
              lessonName: 'Bài 99. Nội dung chưa có trong kho tri thức',
              periods: 1,
              requirements: [],
            },
          ],
        },
      ],
    };

    harness.readStructuredContent.mockResolvedValue({
      ...snapshot,
      structuredContent: transientContent,
    });

    const result = await harness.service.getPl1RequirementSuggestions(
      principal,
      subjectGroupPlanId,
      transientContent,
    );

    expect(result.subjectGroupPlanId).toBe(subjectGroupPlanId);
    expect(result.planRevision).toBe(2);
    expect(result.planStatus).toBe('DRAFT');

    expect(
      result.documents[0]?.distribution.map((item) => ({
        lessonName: item.lessonName,
        status: item.status,
        knowledgeCardId: item.status === 'MATCHED' ? item.knowledgeCardId : null,
      })),
    ).toEqual([
      {
        lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
        status: 'MATCHED',
        knowledgeCardId: 'TH6-C1',
      },
      {
        lessonName: 'Bài 2. Đánh giá thông tin trên Internet',
        status: 'MATCHED',
        knowledgeCardId: 'TH6-C1',
      },
      {
        lessonName: 'Bài 3. Chia sẻ thông tin an toàn',
        status: 'MATCHED',
        knowledgeCardId: 'TH6-D1',
      },
      {
        lessonName: 'Bài 99. Nội dung chưa có trong kho tri thức',
        status: 'NO_MATCH',
        knowledgeCardId: null,
      },
    ]);

    const secondSuggestion = result.documents[0]?.distribution[1];

    expect(secondSuggestion?.status).toBe('MATCHED');

    if (secondSuggestion === undefined || secondSuggestion.status !== 'MATCHED') {
      throw new Error('Expected matched lesson 2 suggestion.');
    }

    expect(secondSuggestion.suggestedRequirements).toHaveLength(3);

    const combinedRequirements = secondSuggestion.suggestedRequirements.join(' ');

    expect(combinedRequirements).not.toContain('độ tin cậy');
    expect(combinedRequirements).not.toContain('chất lượng thông tin');

    expect(harness.readStructuredContent).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId,
    });

    expect(harness.updateStructuredContent).not.toHaveBeenCalled();
  });
});
