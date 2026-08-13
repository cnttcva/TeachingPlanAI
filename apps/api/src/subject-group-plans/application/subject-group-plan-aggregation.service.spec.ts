import type {
  EducationPlanStructuredContent,
  SubjectGroupPlanAggregationSource,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type {
  SubjectGroupPlanAggregationRepository,
  SubjectGroupPlanAggregationRepositoryResult,
} from './subject-group-plan-aggregation.repository-port';
import {
  SubjectGroupPlanAggregationForbiddenError,
  SubjectGroupPlanAggregationService,
  SubjectGroupPlanAggregationSourceSnapshotMismatchError,
  SubjectGroupPlanAggregationValidationError,
} from './subject-group-plan-aggregation.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const subjectGroupPlanId = '20000000-0000-4000-8000-000000000001';

function createContent(
  teachingEquipment = 'Máy tính',
  periods = 2,
): EducationPlanStructuredContent {
  return {
    schemaVersion: 'PL3/v1',
    distribution: [
      {
        lessonName: 'Bài 1',
        periods,
        timing: 'Tuần 1 (Tiết 1, 2)',
        teachingEquipment,
        teachingLocation: 'Phòng học',
      },
    ],
    electiveTopics: [],
    otherDuties: ['Bồi dưỡng học sinh giỏi'],
  };
}

function createSource(
  educationPlanId: string,
  options: {
    readonly subjectName?: string;
    readonly gradeLevel?: number;
    readonly teachingEquipment?: string;
    readonly periods?: number;
  } = {},
): SubjectGroupPlanAggregationSource {
  return {
    educationPlanId,
    title: `Kế hoạch ${educationPlanId}`,
    subjectName: options.subjectName ?? 'Tin học',
    gradeLevel: options.gradeLevel ?? 6,
    sourceRevision: 7,
    sourceFinalizedAt: '2026-08-12T09:00:00.000Z',
    structuredContent: createContent(options.teachingEquipment, options.periods),
  };
}

function createHarness(
  result: SubjectGroupPlanAggregationRepositoryResult = {
    status: 'OK',
    subjectGroupPlanId,
    academicYear: '2026-2027',
    planStatus: 'DRAFT',
    sources: [createSource('30000000-0000-4000-8000-000000000001')],
  },
) {
  const read = jest
    .fn<
      ReturnType<SubjectGroupPlanAggregationRepository['read']>,
      Parameters<SubjectGroupPlanAggregationRepository['read']>
    >()
    .mockResolvedValue(result);

  const repository: SubjectGroupPlanAggregationRepository = {
    read,
  };

  const requireAnyActiveRoleForIdentity = jest.fn().mockResolvedValue({});

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    service: new SubjectGroupPlanAggregationService(repository, currentContextService),
    read,
    requireAnyActiveRoleForIdentity,
  };
}

describe('SubjectGroupPlanAggregationService', () => {
  it('returns SINGLE for one selected PL III source', async () => {
    const harness = createHarness();

    const result = await harness.service.preview(principal, subjectGroupPlanId);

    expect(result.status).toBe('READY');

    expect(result.groups).toHaveLength(1);

    expect(result.groups[0]).toEqual(
      expect.objectContaining({
        subjectName: 'Tin học',
        gradeLevel: 6,
        status: 'SINGLE',
      }),
    );

    expect(result.groups[0]?.canonicalContent).toEqual(createContent());

    expect(result.projection.issues).toEqual([]);
    expect(result.projection.structuredContent?.schemaVersion).toBe('PL1/v1');
    expect(result.projection.structuredContent?.documents).toHaveLength(1);

    expect(result.projection.structuredContent?.documents[0]).toEqual(
      expect.objectContaining({
        subjectName: 'Tin học',
        gradeLevel: 6,
        distribution: [
          {
            lessonName: 'Bài 1',
            periods: 2,
            requirements: [],
          },
        ],
        periodicAssessments: [],
        otherContents: [],
      }),
    );

    expect(harness.read).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      actorMembershipId: principal.schoolUnitMembershipId,
      subjectGroupPlanId,
    });
  });

  it('collapses exact same subject and grade content as IDENTICAL', async () => {
    const harness = createHarness({
      status: 'OK',
      subjectGroupPlanId,
      academicYear: '2026-2027',
      planStatus: 'DRAFT',
      sources: [
        createSource('30000000-0000-4000-8000-000000000002'),
        createSource('30000000-0000-4000-8000-000000000001'),
      ],
    });

    const result = await harness.service.preview(principal, subjectGroupPlanId);

    expect(result.status).toBe('READY');

    expect(result.groups).toHaveLength(1);

    expect(result.groups[0]?.status).toBe('IDENTICAL');

    expect(result.groups[0]?.sources.map((source) => source.educationPlanId)).toEqual([
      '30000000-0000-4000-8000-000000000001',
      '30000000-0000-4000-8000-000000000002',
    ]);

    expect(result.groups[0]?.canonicalContent).toEqual(createContent());
  });

  it('ignores teaching equipment differences in the PL I distribution baseline', async () => {
    const harness = createHarness({
      status: 'OK',
      subjectGroupPlanId,
      academicYear: '2026-2027',
      planStatus: 'DRAFT',
      sources: [
        createSource('30000000-0000-4000-8000-000000000001'),
        createSource('30000000-0000-4000-8000-000000000002', {
          teachingEquipment: 'Máy chiếu',
        }),
      ],
    });

    const result = await harness.service.preview(principal, subjectGroupPlanId);

    expect(result.status).toBe('READY');
    expect(result.groups[0]?.status).toBe('IDENTICAL');
    expect(result.groups[0]?.canonicalContent).toEqual(createContent());
  });

  it('reports CONFLICT when PL I relevant lesson periods differ', async () => {
    const harness = createHarness({
      status: 'OK',
      subjectGroupPlanId,
      academicYear: '2026-2027',
      planStatus: 'DRAFT',
      sources: [
        createSource('30000000-0000-4000-8000-000000000001'),
        createSource('30000000-0000-4000-8000-000000000002', {
          periods: 3,
        }),
      ],
    });

    const result = await harness.service.preview(principal, subjectGroupPlanId);

    expect(result.status).toBe('CONFLICT');

    expect(result.groups[0]).toEqual(
      expect.objectContaining({
        status: 'CONFLICT',
        canonicalContent: null,
      }),
    );

    expect(result.projection).toEqual({
      structuredContent: null,
      issues: [
        {
          type: 'UNRESOLVED_GROUP_CONFLICT',
          subjectName: 'Tin học',
          gradeLevel: 6,
        },
      ],
    });
  });

  it('keeps different grades in different deterministic groups', async () => {
    const harness = createHarness({
      status: 'OK',
      subjectGroupPlanId,
      academicYear: '2026-2027',
      planStatus: 'DRAFT',
      sources: [
        createSource('30000000-0000-4000-8000-000000000002', {
          gradeLevel: 7,
        }),
        createSource('30000000-0000-4000-8000-000000000001', {
          gradeLevel: 6,
        }),
      ],
    });

    const result = await harness.service.preview(principal, subjectGroupPlanId);

    expect(
      result.groups.map((group) => [group.subjectName, group.gradeLevel, group.status]),
    ).toEqual([
      ['Tin học', 6, 'SINGLE'],
      ['Tin học', 7, 'SINGLE'],
    ]);
  });

  it('fails closed when a selected source no longer matches its stored snapshot', async () => {
    const educationPlanId = '30000000-0000-4000-8000-000000000001';

    const harness = createHarness({
      status: 'SOURCE_SNAPSHOT_MISMATCH',
      educationPlanId,
    });

    await expect(harness.service.preview(principal, subjectGroupPlanId)).rejects.toMatchObject({
      educationPlanId,
    });

    await expect(harness.service.preview(principal, subjectGroupPlanId)).rejects.toBeInstanceOf(
      SubjectGroupPlanAggregationSourceSnapshotMismatchError,
    );
  });

  it('requires active leader role before repository access', async () => {
    const harness = createHarness();

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(harness.service.preview(principal, subjectGroupPlanId)).rejects.toBeInstanceOf(
      SubjectGroupPlanAggregationForbiddenError,
    );

    expect(harness.read).not.toHaveBeenCalled();
  });

  it('rejects malformed plan id before authorization', async () => {
    const harness = createHarness();

    await expect(harness.service.preview(principal, 'not-a-uuid')).rejects.toBeInstanceOf(
      SubjectGroupPlanAggregationValidationError,
    );

    expect(harness.requireAnyActiveRoleForIdentity).not.toHaveBeenCalled();

    expect(harness.read).not.toHaveBeenCalled();
  });
});
