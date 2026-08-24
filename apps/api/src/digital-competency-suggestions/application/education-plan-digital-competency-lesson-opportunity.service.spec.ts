import type { EducationPlanConditions } from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  EducationPlanDigitalCompetencyLessonOpportunityRepository,
  EducationPlanDigitalCompetencyRequirementRetrievalResult,
} from './education-plan-digital-competency-lesson-opportunity.repository-port';
import {
  EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError,
  EducationPlanDigitalCompetencyLessonOpportunityService,
} from './education-plan-digital-competency-lesson-opportunity.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '00000000-0000-4000-8000-000000000001',
  userId: '00000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '00000000-0000-4000-8000-000000000003',
  schoolUnitId: '00000000-0000-4000-8000-000000000004',
};

const planId = '00000000-0000-4000-8000-000000000005';
const componentId = '11111111-1111-4111-8111-111111111111';

const conditions: EducationPlanConditions = {
  internetAccess: 'STABLE',
  studentDeviceAccess: 'SHARED',
  teacherDeviceAvailable: true,
  classroomDisplayAvailable: true,
  computerLabAvailable: true,
  studentDigitalReadiness: 'MIXED',
  classSize: 40,
  additionalNotes: '',
};

const candidate = {
  domainCode: '2',
  domainName: 'Giao tiếp và hợp tác',
  componentCode: '2.1',
  componentName: 'Tương tác thông qua công nghệ số',
  score: 13,
  matchedKeywords: ['mạng'],
  subjectPriorityMatched: true,
  matchedRequiredConditions: [],
  requiredConditions: [],
  exclusionCases: [],
  suggestedEvidence: ['Minh chứng số'],
  representativeExample: 'Học sinh thực hiện nhiệm vụ số.',
  sourceReference: 'Khung năng lực số THCS v1.0',
  indicators: [
    {
      code: '2.1.TC1',
      description: 'Chỉ báo kiểm thử',
      gradeBand: '6-7' as const,
      proficiencyLevel: 'TC1' as const,
      sourceReference: 'Khung năng lực số THCS v1.0',
    },
  ],
};

function buildRetrievalResult(
  requirements: readonly { readonly requirementRef: string }[],
  withCandidates: boolean,
): EducationPlanDigitalCompetencyRequirementRetrievalResult {
  return {
    frameworkVersion: '1.0',
    gradeBand: '6-7',
    proficiencyLevel: 'TC1',
    mappingRules: ['Deterministic only.'],
    requirements: requirements.map((requirement) => ({
      requirementRef: requirement.requirementRef,
      candidates: withCandidates
        ? [
            {
              digitalCompetencyComponentId: componentId,
              candidate,
            },
          ]
        : [],
    })),
  };
}

function createHarness(input?: {
  readonly distribution?: readonly { readonly lessonName: string }[] | null;
  readonly planConditions?: EducationPlanConditions | null;
  readonly withCandidates?: boolean;
}) {
  const retrieveRequirementCandidates: jest.MockedFunction<
    EducationPlanDigitalCompetencyLessonOpportunityRepository['retrieveRequirementCandidates']
  > = jest.fn();

  retrieveRequirementCandidates.mockImplementation(async (request) =>
    buildRetrievalResult(request.requirements, input?.withCandidates ?? true),
  );

  const repository: EducationPlanDigitalCompetencyLessonOpportunityRepository = {
    readOwnedPlanForLessonOpportunities: jest.fn(async () => ({
      planRevision: 7,
      subjectName: 'Tin học',
      gradeLevel: 7,
      conditions: input?.planConditions === undefined ? conditions : input.planConditions,
      distribution:
        input?.distribution === undefined
          ? [
              { lessonName: 'Bài 5. Ứng xử trên mạng' },
              { lessonName: 'Bài 5. Ứng xử trên mạng' },
              { lessonName: 'Kiểm tra giữa kì' },
              { lessonName: 'Bài 4. Mạng xã hội và một số kênh trao đổi thông tin trên Internet' },
            ]
          : input.distribution,
    })),
    retrieveRequirementCandidates,
  };

  return {
    service: new EducationPlanDigitalCompetencyLessonOpportunityService(repository),
    retrieveRequirementCandidates,
  };
}

describe('EducationPlanDigitalCompetencyLessonOpportunityService', () => {
  it('builds deterministic lesson opportunities with one batch retrieval call', async () => {
    const harness = createHarness();

    const result = await harness.service.getLessonOpportunities(principal, planId);

    expect(result.status).toBe('CANDIDATES_FOUND');
    if (result.status !== 'CANDIDATES_FOUND') {
      throw new Error('Expected candidates.');
    }

    expect(harness.retrieveRequirementCandidates).toHaveBeenCalledTimes(1);

    const request = harness.retrieveRequirementCandidates.mock.calls[0]?.[0];
    expect(request).toBeDefined();
    expect(new Set(request?.requirements.map((item) => item.requirementRef)).size).toBe(
      request?.requirements.length,
    );

    expect(result.opportunities).toHaveLength(2);

    expect(result.opportunities[0]).toEqual(
      expect.objectContaining({
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: 0,
          lessonNameSnapshot: 'Bài 5. Ứng xử trên mạng',
        },
        digitalCompetencyComponentId: componentId,
        subjectRequirementRefs: ['SR-TH7-D1-01', 'SR-TH7-D1-02', 'SR-TH7-D1-03', 'SR-TH7-D1-04'],
      }),
    );

    expect(result.opportunities[1]).toEqual(
      expect.objectContaining({
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: 3,
          lessonNameSnapshot: 'Bài 4. Mạng xã hội và một số kênh trao đổi thông tin trên Internet',
        },
        digitalCompetencyComponentId: componentId,
        subjectRequirementRefs: ['SR-TH7-C1-01', 'SR-TH7-C1-02', 'SR-TH7-C1-03'],
      }),
    );
  });

  it('fails closed when no PL III lesson exactly matches canonical YCCD knowledge', async () => {
    const harness = createHarness({
      distribution: [{ lessonName: 'Bài 17. Thuật toán sắp xếp nâng cao' }],
    });

    await expect(harness.service.getLessonOpportunities(principal, planId)).resolves.toEqual({
      status: 'NO_RELEVANT_OPPORTUNITY',
      planRevision: 7,
      reason: 'NO_EXACT_YCCD_MATCH',
      opportunities: [],
    });

    expect(harness.retrieveRequirementCandidates).not.toHaveBeenCalled();
  });

  it('returns no opportunity when exact YCCD exists but no competency relation matches', async () => {
    const harness = createHarness({ withCandidates: false });

    await expect(harness.service.getLessonOpportunities(principal, planId)).resolves.toEqual({
      status: 'NO_RELEVANT_OPPORTUNITY',
      planRevision: 7,
      reason: 'NO_DIGITAL_COMPETENCY_MATCH',
      opportunities: [],
    });

    expect(harness.retrieveRequirementCandidates).toHaveBeenCalledTimes(1);
  });

  it('requires real-world conditions before deterministic feasibility evaluation', async () => {
    const harness = createHarness({ planConditions: null });

    await expect(harness.service.getLessonOpportunities(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyLessonOpportunityInputIncompleteError,
    );

    expect(harness.retrieveRequirementCandidates).not.toHaveBeenCalled();
  });
});
