import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyContext } from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
import type { EducationPlanDigitalCompetencyService } from '../../digital-competency-suggestions/application/education-plan-digital-competency.service';
import { EducationPlanPedagogicalSuggestionGenerationInvalidError } from './education-plan-pedagogical-suggestion.service';
import {
  EducationPlanPedagogicalSuggestionOrchestrationService,
  EducationPlanPedagogicalSuggestionProviderRequestFailedError,
  EducationPlanPedagogicalSuggestionProviderUnavailableError,
  EducationPlanPedagogicalSuggestionRateLimitedError,
} from './education-plan-pedagogical-suggestion-orchestration.service';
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

const plan = {
  subjectName: 'Tin học',
  gradeLevel: 6,
  contentText: 'Học sinh trực tiếp tìm kiếm bằng từ khóa và lọc kết quả phù hợp.',
  conditions,
};

const insufficientContext: EducationPlanDigitalCompetencyContext = {
  plan,
  retrievalResult: {
    status: 'INSUFFICIENT_BASIS',
    frameworkVersion: '1.0',
    gradeBand: '6-7',
    proficiencyLevel: 'TC1',
    mappingRules: ['Học sinh phải trực tiếp thực hiện hành động số.'],
    candidates: [],
  },
};

const candidateContext: EducationPlanDigitalCompetencyContext = {
  plan,
  retrievalResult: {
    status: 'CANDIDATES_FOUND',
    frameworkVersion: '1.0',
    gradeBand: '6-7',
    proficiencyLevel: 'TC1',
    mappingRules: ['Học sinh phải trực tiếp thực hiện hành động số.'],
    candidates: [candidate],
  },
};

const generatedContent = {
  suggestedDistributionIndex: -1,
  integrationSuggestion: 'Tích hợp nhiệm vụ tìm kiếm và lựa chọn nguồn vào hoạt động học tập.',
  learningActivity: 'Học sinh làm việc theo nhóm để xác định từ khóa và tìm kiếm nguồn.',
  studentDigitalAction: 'Học sinh trực tiếp nhập từ khóa, mở kết quả và lọc nguồn.',
  productEvidence: 'Bảng ghi từ khóa, nguồn lựa chọn và căn cứ lựa chọn.',
  assessmentSuggestion: 'Đánh giá từ khóa, độ phù hợp của nguồn và sản phẩm nhóm.',
  rationale: 'Phương án phù hợp với ứng viên năng lực số và thiết bị dùng chung.',
};

function createHarness() {
  const getCandidateContext = jest.fn<
    Promise<EducationPlanDigitalCompetencyContext>,
    [AuthenticatedPrincipal, string]
  >();

  const digitalCompetencyService = {
    getCandidateContext,
  } as unknown as EducationPlanDigitalCompetencyService;

  const resolve = jest.fn<Promise<PedagogicalSuggestionGenerator | null>, [string]>();

  const resolver: SchoolUnitPedagogicalSuggestionGeneratorResolver = {
    resolve,
  };

  const generate = jest.fn<Promise<unknown>, [PedagogicalSuggestionGeneratorInput]>();

  const generator: PedagogicalSuggestionGenerator = {
    generate,
  };

  const service = new EducationPlanPedagogicalSuggestionOrchestrationService(
    digitalCompetencyService,
    resolver,
  );

  return {
    service,
    getCandidateContext,
    resolve,
    generate,
    generator,
  };
}

describe('EducationPlanPedagogicalSuggestionOrchestrationService', () => {
  it('returns deterministic insufficient basis without resolving an AI provider', async () => {
    const harness = createHarness();

    harness.getCandidateContext.mockResolvedValue(insufficientContext);

    const result = await harness.service.generate(principal, planId);

    expect(result.status).toBe('INSUFFICIENT_BASIS');
    expect(result.suggestions).toEqual([]);

    expect(harness.getCandidateContext).toHaveBeenCalledWith(principal, planId);

    expect(harness.resolve).not.toHaveBeenCalled();
    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('resolves the provider using only the authenticated SchoolUnit and generates suggestions', async () => {
    const harness = createHarness();

    harness.getCandidateContext.mockResolvedValue(candidateContext);
    harness.resolve.mockResolvedValue(harness.generator);
    harness.generate.mockResolvedValue(generatedContent);

    const result = await harness.service.generate(principal, planId);

    expect(harness.resolve).toHaveBeenCalledTimes(1);
    expect(harness.resolve).toHaveBeenCalledWith(principal.schoolUnitId);

    expect(harness.generate).toHaveBeenCalledTimes(1);

    expect(result.status).toBe('SUGGESTIONS_GENERATED');
    expect(result.suggestions).toHaveLength(1);

    expect(result.suggestions[0]?.candidate.componentCode).toBe('1.1');
    expect(result.suggestions[0]?.integrationSuggestion).toBe(
      generatedContent.integrationSuggestion,
    );
  });

  it('fails closed when the SchoolUnit has no usable provider', async () => {
    const harness = createHarness();

    harness.getCandidateContext.mockResolvedValue(candidateContext);
    harness.resolve.mockResolvedValue(null);

    await expect(harness.service.generate(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanPedagogicalSuggestionProviderUnavailableError,
    );

    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('converts provider quota/rate limit failures into a dedicated rate-limit error', async () => {
    const harness = createHarness();

    harness.getCandidateContext.mockResolvedValue(candidateContext);
    harness.resolve.mockResolvedValue(harness.generator);
    harness.generate.mockRejectedValue({
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Quota exceeded.',
    });

    await expect(harness.service.generate(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanPedagogicalSuggestionRateLimitedError,
    );
  });

  it('converts provider transport/runtime failures into a provider request failure', async () => {
    const harness = createHarness();

    harness.getCandidateContext.mockResolvedValue(candidateContext);
    harness.resolve.mockResolvedValue(harness.generator);
    harness.generate.mockRejectedValue(new Error('provider transport failed'));

    await expect(harness.service.generate(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanPedagogicalSuggestionProviderRequestFailedError,
    );
  });

  it('preserves strict application validation failures instead of treating them as valid AI output', async () => {
    const harness = createHarness();

    harness.getCandidateContext.mockResolvedValue(candidateContext);
    harness.resolve.mockResolvedValue(harness.generator);

    harness.generate.mockResolvedValue({
      ...generatedContent,
      indicatorCodes: ['1.1.TC1b'],
    });

    await expect(harness.service.generate(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanPedagogicalSuggestionGenerationInvalidError,
    );
  });
});
