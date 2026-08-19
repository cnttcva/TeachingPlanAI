import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencySuggestionResult,
} from '@teaching-plan-ai/contracts';

import {
  EducationPlanPedagogicalSuggestionContextInvalidError,
  EducationPlanPedagogicalSuggestionGenerationInvalidError,
  EducationPlanPedagogicalSuggestionService,
} from './education-plan-pedagogical-suggestion.service';
import type {
  PedagogicalSuggestionGenerator,
  PedagogicalSuggestionGeneratorInput,
} from './pedagogical-suggestion-generator-port';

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
  matchedRequiredConditions: ['internetAccess=STABLE'],
  requiredConditions: ['Học sinh trực tiếp thực hiện hành động số.'],
  exclusionCases: ['Giáo viên thao tác thay cho học sinh.'],
  suggestedEvidence: ['Danh sách kết quả tìm kiếm có nguồn.'],
  representativeExample: 'Học sinh tìm kiếm và lọc thông tin phù hợp với nhiệm vụ.',
  sourceReference: 'THCS-v1.0',
  indicators: [
    {
      code: '1.1.TC1a',
      description: 'Xác định nhu cầu thông tin.',
      gradeBand: '6-7',
      proficiencyLevel: 'TC1',
      sourceReference: 'THCS-v1.0',
    },
  ],
};

function makeCandidateResult(): EducationPlanDigitalCompetencySuggestionResult {
  return {
    status: 'CANDIDATES_FOUND',
    frameworkVersion: '1.0',
    gradeBand: '6-7',
    proficiencyLevel: 'TC1',
    mappingRules: [
      'Học sinh phải trực tiếp thực hiện hành động số.',
      'Giáo viên phải duyệt trước khi xuất.',
    ],
    candidates: [candidate],
  };
}

function makeInsufficientResult(): EducationPlanDigitalCompetencySuggestionResult {
  return {
    status: 'INSUFFICIENT_BASIS',
    frameworkVersion: '1.0',
    gradeBand: '6-7',
    proficiencyLevel: 'TC1',
    mappingRules: ['Không đủ căn cứ thì không gán mã.'],
    candidates: [],
  };
}

const distributionTargets = [
  {
    kind: 'PL3_DISTRIBUTION' as const,
    distributionIndex: 0,
    lessonNameSnapshot: 'Bài 1. Khởi động',
  },
  {
    kind: 'PL3_DISTRIBUTION' as const,
    distributionIndex: 1,
    lessonNameSnapshot: 'Bài 2. Tìm kiếm thông tin',
  },
];

function makeGeneratedContent() {
  return {
    suggestedDistributionIndex: 1,
    integrationSuggestion: 'Tích hợp hoạt động tìm kiếm thông tin vào nhiệm vụ học tập của bài.',
    learningActivity: 'Học sinh làm việc theo nhóm, xác định từ khóa và tìm các nguồn phù hợp.',
    studentDigitalAction: 'Học sinh trực tiếp nhập từ khóa, xem kết quả và lọc thông tin.',
    productEvidence: 'Bảng tổng hợp nguồn thông tin và lý do lựa chọn của từng nhóm.',
    assessmentSuggestion:
      'Đánh giá mức độ phù hợp của từ khóa, nguồn và căn cứ lựa chọn thông tin.',
    rationale: 'Hoạt động tạo ra hành động số trực tiếp và sản phẩm quan sát được của học sinh.',
  };
}

class FakePedagogicalSuggestionGenerator implements PedagogicalSuggestionGenerator {
  readonly inputs: PedagogicalSuggestionGeneratorInput[] = [];

  constructor(private readonly outputs: unknown[]) {}

  async generate(input: PedagogicalSuggestionGeneratorInput): Promise<unknown> {
    this.inputs.push(input);

    return this.outputs.shift();
  }
}

class DeferredPedagogicalSuggestionGenerator implements PedagogicalSuggestionGenerator {
  readonly inputs: PedagogicalSuggestionGeneratorInput[] = [];
  readonly resolvers: ((value: unknown) => void)[] = [];

  generate(input: PedagogicalSuggestionGeneratorInput): Promise<unknown> {
    this.inputs.push(input);

    return new Promise((resolve) => {
      this.resolvers.push(resolve);
    });
  }
}

describe('EducationPlanPedagogicalSuggestionService', () => {
  it('does not call AI when deterministic retrieval has insufficient basis', async () => {
    const generator = new FakePedagogicalSuggestionGenerator([]);
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const result = await service.generate({
      subjectName: 'Tin học',
      gradeLevel: 6,
      contentText: 'Học sinh đọc câu hỏi và làm bài vào vở.',
      conditions,
      retrievalResult: makeInsufficientResult(),
      distributionTargets,
    });

    expect(result.status).toBe('INSUFFICIENT_BASIS');
    expect(result.suggestions).toEqual([]);
    expect(generator.inputs).toHaveLength(0);
  });

  it('generates pedagogy for each deterministic candidate without accepting AI competency codes', async () => {
    const generator = new FakePedagogicalSuggestionGenerator([makeGeneratedContent()]);
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const result = await service.generate({
      subjectName: 'Tin học',
      gradeLevel: 6,
      contentText: 'Học sinh trực tiếp sử dụng công cụ tìm kiếm, nhập từ khóa và lọc kết quả.',
      conditions,
      retrievalResult: makeCandidateResult(),
      distributionTargets,
    });

    expect(result.status).toBe('SUGGESTIONS_GENERATED');
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0]?.candidate).toEqual(candidate);
    expect(result.suggestions[0]?.suggestedTarget).toEqual(distributionTargets[1]);

    expect(result.suggestions[0]).toMatchObject({
      integrationSuggestion: makeGeneratedContent().integrationSuggestion,
      learningActivity: makeGeneratedContent().learningActivity,
      studentDigitalAction: makeGeneratedContent().studentDigitalAction,
      productEvidence: makeGeneratedContent().productEvidence,
      assessmentSuggestion: makeGeneratedContent().assessmentSuggestion,
      rationale: makeGeneratedContent().rationale,
    });

    expect(generator.inputs).toHaveLength(1);
    expect(generator.inputs[0]?.candidate).toEqual(candidate);
    expect(generator.inputs[0]?.mappingRules).toEqual(makeCandidateResult().mappingRules);
    expect(generator.inputs[0]?.conditions).toEqual(conditions);
    expect(generator.inputs[0]?.distributionTargets).toEqual(distributionTargets);
  });


  it('generates only the top three deterministic candidates and starts them concurrently', async () => {
    const candidates = Array.from({ length: 5 }, (_, index) => ({
      ...candidate,
      componentCode: `1.${index + 1}`,
      componentName: `Thành phần ${index + 1}`,
      score: 100 - index,
    }));
    const retrievalResult: EducationPlanDigitalCompetencySuggestionResult = {
      ...makeCandidateResult(),
      candidates,
    };
    const generator = new DeferredPedagogicalSuggestionGenerator();
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const pending = service.generate({
      subjectName: 'Tin học',
      gradeLevel: 6,
      contentText: 'Học sinh trực tiếp thực hiện nhiệm vụ số.',
      conditions,
      retrievalResult,
      distributionTargets,
    });

    await Promise.resolve();

    expect(generator.inputs).toHaveLength(3);
    expect(generator.inputs.map((input) => input.candidate.componentCode)).toEqual([
      '1.1',
      '1.2',
      '1.3',
    ]);

    for (const resolve of generator.resolvers) {
      resolve(makeGeneratedContent());
    }

    const result = await pending;

    expect(result.status).toBe('SUGGESTIONS_GENERATED');
    expect(result.suggestions).toHaveLength(3);
    expect(result.suggestions.map((item) => item.candidate.componentCode)).toEqual([
      '1.1',
      '1.2',
      '1.3',
    ]);
  });

  it('fails closed to no suggested target when provider index is outside PL III distribution', async () => {
    const generator = new FakePedagogicalSuggestionGenerator([
      {
        ...makeGeneratedContent(),
        suggestedDistributionIndex: 999,
      },
    ]);
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const result = await service.generate({
      subjectName: 'Tin học',
      gradeLevel: 6,
      contentText: 'Học sinh tìm kiếm và lọc thông tin.',
      conditions,
      retrievalResult: makeCandidateResult(),
      distributionTargets,
    });

    expect(result.status).toBe('SUGGESTIONS_GENERATED');
    expect(result.suggestions[0]?.suggestedTarget).toBeNull();
  });

  it('rejects provider output that attempts to return competency codes', async () => {
    const generator = new FakePedagogicalSuggestionGenerator([
      {
        ...makeGeneratedContent(),
        indicatorCodes: ['1.1.TC1a'],
      },
    ]);

    const service = new EducationPlanPedagogicalSuggestionService(generator);

    await expect(
      service.generate({
        subjectName: 'Tin học',
        gradeLevel: 6,
        contentText: 'Học sinh tìm kiếm và lọc thông tin.',
        conditions,
        retrievalResult: makeCandidateResult(),
        distributionTargets,
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionGenerationInvalidError);
  });

  it('rejects blank pedagogical fields from the provider', async () => {
    const generator = new FakePedagogicalSuggestionGenerator([
      {
        ...makeGeneratedContent(),
        studentDigitalAction: '   ',
      },
    ]);

    const service = new EducationPlanPedagogicalSuggestionService(generator);

    await expect(
      service.generate({
        subjectName: 'Tin học',
        gradeLevel: 6,
        contentText: 'Học sinh tìm kiếm và lọc thông tin.',
        conditions,
        retrievalResult: makeCandidateResult(),
        distributionTargets,
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionGenerationInvalidError);
  });

  it('rejects inconsistent grade-band retrieval context before calling AI', async () => {
    const generator = new FakePedagogicalSuggestionGenerator([makeGeneratedContent()]);
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    await expect(
      service.generate({
        subjectName: 'Tin học',
        gradeLevel: 8,
        contentText: 'Học sinh tìm kiếm và lọc thông tin.',
        conditions,
        retrievalResult: makeCandidateResult(),
        distributionTargets,
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionContextInvalidError);

    expect(generator.inputs).toHaveLength(0);
  });
});
