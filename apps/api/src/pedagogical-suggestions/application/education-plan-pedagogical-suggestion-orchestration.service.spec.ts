import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencyLessonOpportunityResult,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyLessonOpportunityService } from '../../digital-competency-suggestions/application/education-plan-digital-competency-lesson-opportunity.service';
import { EducationPlanPedagogicalSuggestionGenerationInvalidError } from './education-plan-pedagogical-suggestion.service';
import {
  EducationPlanPedagogicalSuggestionOrchestrationService,
  EducationPlanPedagogicalSuggestionProviderRequestFailedError,
  EducationPlanPedagogicalSuggestionProviderUnavailableError,
  EducationPlanPedagogicalSuggestionRateLimitedError,
} from './education-plan-pedagogical-suggestion-orchestration.service';
import type { EducationPlanPedagogicalReviewGenerationContext } from './pedagogical-review.repository-port';
import type {
  PedagogicalSuggestionGenerator,
  PedagogicalSuggestionGeneratorInput,
} from './pedagogical-suggestion-generator-port';
import type { SchoolUnitPedagogicalSuggestionGeneratorResolver } from './school-unit-pedagogical-suggestion-generator-resolver-port';

const principal: AuthenticatedPrincipal = {
  sessionId: '00000000-0000-4000-8000-000000000001',
  userId: '00000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '00000000-0000-4000-8000-000000000003',
  schoolUnitId: '00000000-0000-4000-8000-000000000004',
};

const planId = '00000000-0000-4000-8000-000000000005';

const conditions: EducationPlanConditions = {
  internetAccess: 'STABLE',
  studentDeviceAccess: 'SHARED',
  teacherDeviceAvailable: true,
  classroomDisplayAvailable: true,
  computerLabAvailable: false,
  studentDigitalReadiness: 'MIXED',
  classSize: 40,
  additionalNotes: '',
};

const generationContext: EducationPlanPedagogicalReviewGenerationContext = {
  planRevision: 7,
  subjectName: 'Tin học',
  gradeLevel: 6,
  contentText: 'Nội dung kế hoạch đã lưu.',
  conditions,
  distributionTargets: [
    {
      kind: 'PL3_DISTRIBUTION',
      distributionIndex: 1,
      lessonNameSnapshot: 'Bài 2. Tìm kiếm thông tin',
    },
  ],
};

const candidate: EducationPlanDigitalCompetencyComponentCandidate = {
  domainCode: '1',
  domainName: 'Khai thác dữ liệu và thông tin',
  componentCode: '1.1',
  componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',
  score: 30,
  matchedKeywords: ['tìm kiếm', 'từ khóa', 'lọc'],
  subjectPriorityMatched: true,
  matchedRequiredConditions: [],
  requiredConditions: ['Học sinh trực tiếp thực hiện hành động tìm kiếm trong môi trường số.'],
  exclusionCases: ['Giáo viên tự tìm và trình chiếu tài liệu cho học sinh xem.'],
  suggestedEvidence: ['Danh sách từ khóa.', 'Danh mục nguồn đã lọc.'],
  representativeExample: 'Học sinh xác định từ khóa, tìm và lọc các nguồn số phù hợp.',
  sourceReference: 'THCS-v1.0',
  indicators: [
    {
      code: '1.1.TC1b',
      description: 'Thực hiện tìm kiếm để tìm dữ liệu, thông tin và nội dung trong môi trường số.',
      gradeBand: '6-7',
      proficiencyLevel: 'TC1',
      sourceReference: 'THCS-v1.0',
    },
  ],
};

const opportunityResult: EducationPlanDigitalCompetencyLessonOpportunityResult = {
  status: 'CANDIDATES_FOUND',
  planRevision: 7,
  frameworkVersion: '1.0',
  gradeBand: '6-7',
  proficiencyLevel: 'TC1',
  mappingRules: ['Học sinh phải trực tiếp thực hiện hành động số.'],
  opportunities: [
    {
      target: generationContext.distributionTargets[0]!,
      digitalCompetencyComponentId: '10000000-0000-4000-8000-000000000001',
      subjectRequirementRefs: ['TH6-A1-R1'],
      candidate,
    },
  ],
};

function makeGeneratedBatch(input: PedagogicalSuggestionGeneratorInput) {
  return {
    items: input.opportunities.map((opportunity) => ({
      opportunityKey: opportunity.opportunityKey,
      integrationSuggestion: 'Tích hợp nhiệm vụ tìm kiếm và lựa chọn nguồn.',
      learningActivity: 'Học sinh làm việc theo nhóm để xác định từ khóa và tìm kiếm nguồn.',
      studentDigitalAction: 'Học sinh trực tiếp nhập từ khóa, mở kết quả và lọc nguồn.',
      productEvidence: 'Bảng ghi từ khóa, nguồn lựa chọn và căn cứ lựa chọn.',
      assessmentSuggestion: 'Đánh giá từ khóa, độ phù hợp của nguồn và sản phẩm nhóm.',
      rationale: 'Phương án phù hợp với cơ hội năng lực số đã được xác định.',
    })),
  };
}

function createHarness() {
  const getLessonOpportunities = jest.fn<
    Promise<EducationPlanDigitalCompetencyLessonOpportunityResult>,
    [AuthenticatedPrincipal, string]
  >();

  const lessonOpportunityService = {
    getLessonOpportunities,
  } as unknown as EducationPlanDigitalCompetencyLessonOpportunityService;

  const resolve = jest.fn<Promise<PedagogicalSuggestionGenerator | null>, [string]>();

  const resolver: SchoolUnitPedagogicalSuggestionGeneratorResolver = {
    resolve,
  };

  const generate = jest.fn<Promise<unknown>, [PedagogicalSuggestionGeneratorInput]>();

  const generator: PedagogicalSuggestionGenerator = {
    generate,
  };

  const service = new EducationPlanPedagogicalSuggestionOrchestrationService(
    lessonOpportunityService,
    resolver,
  );

  return {
    service,
    getLessonOpportunities,
    resolve,
    generate,
    generator,
  };
}

describe('EducationPlanPedagogicalSuggestionOrchestrationService', () => {
  it('does not resolve an AI provider when deterministic lesson opportunities are absent', async () => {
    const harness = createHarness();

    harness.getLessonOpportunities.mockResolvedValue({
      status: 'NO_RELEVANT_OPPORTUNITY',
      planRevision: generationContext.planRevision,
      reason: 'NO_DIGITAL_COMPETENCY_MATCH',
      opportunities: [],
    });

    const result = await harness.service.generate(principal, planId, generationContext);

    expect(result.status).toBe('INSUFFICIENT_BASIS');
    expect(result.suggestions).toEqual([]);
    expect(harness.resolve).not.toHaveBeenCalled();
    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('contextualizes only deterministic fixed lesson opportunities', async () => {
    const harness = createHarness();

    harness.getLessonOpportunities.mockResolvedValue(opportunityResult);
    harness.resolve.mockResolvedValue(harness.generator);
    harness.generate.mockImplementation(async (input) => makeGeneratedBatch(input));

    const result = await harness.service.generate(principal, planId, generationContext);

    expect(harness.resolve).toHaveBeenCalledTimes(1);
    expect(harness.resolve).toHaveBeenCalledWith(principal.schoolUnitId);
    expect(harness.generate).toHaveBeenCalledTimes(1);

    expect(result.status).toBe('SUGGESTIONS_GENERATED');
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0]?.suggestedTarget).toEqual(
      opportunityResult.opportunities[0]?.target,
    );
    expect(result.suggestions[0]?.digitalCompetencyComponentId).toBe(
      opportunityResult.opportunities[0]?.digitalCompetencyComponentId,
    );
    expect(result.suggestions[0]?.subjectRequirementRefs).toEqual(['TH6-A1-R1']);

    const providerInput = harness.generate.mock.calls[0]?.[0];
    expect(providerInput?.conditions).toEqual(conditions);
    expect(providerInput?.opportunities[0]?.target).toEqual(
      opportunityResult.opportunities[0]?.target,
    );
    expect(providerInput).not.toHaveProperty('contentText');
    expect(providerInput).not.toHaveProperty('distributionTargets');
  });

  it('fails closed before AI when plan revision changed between generation context and opportunities', async () => {
    const harness = createHarness();

    harness.getLessonOpportunities.mockResolvedValue({
      ...opportunityResult,
      planRevision: generationContext.planRevision + 1,
    });

    await expect(
      harness.service.generate(principal, planId, generationContext),
    ).rejects.toBeInstanceOf(Error);

    expect(harness.resolve).not.toHaveBeenCalled();
    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('fails closed when the SchoolUnit has no usable provider', async () => {
    const harness = createHarness();

    harness.getLessonOpportunities.mockResolvedValue(opportunityResult);
    harness.resolve.mockResolvedValue(null);

    await expect(
      harness.service.generate(principal, planId, generationContext),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionProviderUnavailableError);

    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('converts provider quota or rate-limit failures into a dedicated error', async () => {
    const harness = createHarness();

    harness.getLessonOpportunities.mockResolvedValue(opportunityResult);
    harness.resolve.mockResolvedValue(harness.generator);
    harness.generate.mockRejectedValue({
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Quota exceeded.',
    });

    await expect(
      harness.service.generate(principal, planId, generationContext),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionRateLimitedError);
  });

  it('converts provider transport failures into a provider request failure', async () => {
    const harness = createHarness();

    harness.getLessonOpportunities.mockResolvedValue(opportunityResult);
    harness.resolve.mockResolvedValue(harness.generator);
    harness.generate.mockRejectedValue(new Error('provider transport failed'));

    await expect(
      harness.service.generate(principal, planId, generationContext),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionProviderRequestFailedError);
  });

  it('preserves strict application validation failures instead of accepting provider authority', async () => {
    const harness = createHarness();

    harness.getLessonOpportunities.mockResolvedValue(opportunityResult);
    harness.resolve.mockResolvedValue(harness.generator);
    harness.generate.mockResolvedValue({
      items: [
        {
          ...makeGeneratedBatch({
            subjectName: generationContext.subjectName,
            gradeLevel: generationContext.gradeLevel,
            conditions,
            frameworkVersion: '1.0',
            mappingRules: opportunityResult.mappingRules,
            opportunities: [
              {
                opportunityKey: 'opp-0',
                target: opportunityResult.opportunities[0]!.target,
                subjectRequirementRefs: ['TH6-A1-R1'],
                candidate,
              },
            ],
          }).items[0],
          indicatorCodes: ['1.1.TC1b'],
        },
      ],
    });

    await expect(
      harness.service.generate(principal, planId, generationContext),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionGenerationInvalidError);
  });
});
