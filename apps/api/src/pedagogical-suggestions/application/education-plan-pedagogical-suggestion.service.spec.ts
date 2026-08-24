import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanDigitalCompetencyLessonOpportunity,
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

function makeOpportunity(
  distributionIndex: number,
  componentNumber: number,
): EducationPlanDigitalCompetencyLessonOpportunity {
  return {
    target: {
      kind: 'PL3_DISTRIBUTION',
      distributionIndex,
      lessonNameSnapshot: `Bài ${distributionIndex + 1}`,
    },
    digitalCompetencyComponentId: `10000000-0000-4000-8000-${String(componentNumber).padStart(12, '0')}`,
    subjectRequirementRefs: [`REQ-${distributionIndex}-${componentNumber}`],
    candidate: {
      ...candidate,
      componentCode: `1.${componentNumber}`,
      componentName: `Thành phần ${componentNumber}`,
      score: 100 - componentNumber,
    },
  };
}

function makeGeneratedItem(opportunityKey: string) {
  return {
    opportunityKey,
    integrationSuggestion: `Tích hợp ${opportunityKey}.`,
    learningActivity: `Hoạt động ${opportunityKey}.`,
    studentDigitalAction: `Hành động số ${opportunityKey}.`,
    productEvidence: `Minh chứng ${opportunityKey}.`,
    assessmentSuggestion: `Đánh giá ${opportunityKey}.`,
    rationale: `Lý do ${opportunityKey}.`,
  };
}

class FakePedagogicalSuggestionGenerator implements PedagogicalSuggestionGenerator {
  readonly inputs: PedagogicalSuggestionGeneratorInput[] = [];

  constructor(
    private readonly responder: (input: PedagogicalSuggestionGeneratorInput) => unknown = (
      input,
    ) => ({
      items: input.opportunities.map((opportunity) =>
        makeGeneratedItem(opportunity.opportunityKey),
      ),
    }),
  ) {}

  async generate(input: PedagogicalSuggestionGeneratorInput): Promise<unknown> {
    this.inputs.push(input);
    return this.responder(input);
  }
}

function makeInput(opportunities: readonly EducationPlanDigitalCompetencyLessonOpportunity[]) {
  return {
    subjectName: 'Tin học',
    gradeLevel: 6,
    conditions,
    frameworkVersion: '1.0' as const,
    gradeBand: '6-7' as const,
    proficiencyLevel: 'TC1' as const,
    mappingRules: ['Học sinh phải trực tiếp thực hiện hành động số.'],
    opportunities,
  };
}

describe('EducationPlanPedagogicalSuggestionService', () => {
  it('does not call AI when there is no deterministic lesson opportunity', async () => {
    const generator = new FakePedagogicalSuggestionGenerator();
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const result = await service.generate(makeInput([]));

    expect(result.status).toBe('INSUFFICIENT_BASIS');
    expect(result.suggestions).toEqual([]);
    expect(generator.inputs).toHaveLength(0);
  });

  it('uses fixed deterministic targets and preserves canonical provenance', async () => {
    const opportunity = makeOpportunity(3, 1);
    const generator = new FakePedagogicalSuggestionGenerator();
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const result = await service.generate(makeInput([opportunity]));

    expect(result.status).toBe('SUGGESTIONS_GENERATED');
    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0]?.suggestedTarget).toEqual(opportunity.target);
    expect(result.suggestions[0]?.digitalCompetencyComponentId).toBe(
      opportunity.digitalCompetencyComponentId,
    );
    expect(result.suggestions[0]?.subjectRequirementRefs).toEqual(
      opportunity.subjectRequirementRefs,
    );

    expect(generator.inputs[0]?.opportunities).toEqual([
      {
        opportunityKey: 'opp-0',
        target: opportunity.target,
        subjectRequirementRefs: opportunity.subjectRequirementRefs,
        candidate: opportunity.candidate,
      },
    ]);
  });

  it('keeps at most two AI opportunities per lesson without imposing a whole-plan quota', async () => {
    const opportunities = [
      makeOpportunity(0, 1),
      makeOpportunity(0, 2),
      makeOpportunity(0, 3),
      makeOpportunity(1, 4),
      makeOpportunity(1, 5),
      makeOpportunity(1, 6),
      makeOpportunity(2, 7),
      makeOpportunity(2, 8),
    ];
    const generator = new FakePedagogicalSuggestionGenerator();
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const result = await service.generate(makeInput(opportunities));

    expect(result.suggestions).toHaveLength(6);
    expect(result.suggestions.map((item) => item.suggestedTarget?.distributionIndex)).toEqual([
      0, 0, 1, 1, 2, 2,
    ]);
    expect(generator.inputs).toHaveLength(1);
    expect(generator.inputs[0]?.opportunities).toHaveLength(6);
  });

  it('processes every selected opportunity across technical batches without truncation', async () => {
    const opportunities = [
      makeOpportunity(0, 1),
      makeOpportunity(0, 2),
      makeOpportunity(1, 3),
      makeOpportunity(1, 4),
      makeOpportunity(2, 5),
      makeOpportunity(2, 6),
      makeOpportunity(3, 7),
    ];
    const generator = new FakePedagogicalSuggestionGenerator();
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    const result = await service.generate(makeInput(opportunities));

    expect(result.suggestions).toHaveLength(7);
    expect(generator.inputs).toHaveLength(2);
    expect(generator.inputs[0]?.opportunities).toHaveLength(6);
    expect(generator.inputs[1]?.opportunities).toHaveLength(1);
    expect(
      generator.inputs.flatMap((input) => input.opportunities.map((item) => item.opportunityKey)),
    ).toEqual(['opp-0', 'opp-1', 'opp-2', 'opp-3', 'opp-4', 'opp-5', 'opp-6']);
  });

  it('fails closed when provider correlation keys are missing, duplicated, or unknown', async () => {
    const opportunity = makeOpportunity(0, 1);

    for (const response of [
      { items: [] },
      { items: [makeGeneratedItem('opp-0'), makeGeneratedItem('opp-0')] },
      { items: [makeGeneratedItem('opp-999')] },
    ]) {
      const generator = new FakePedagogicalSuggestionGenerator(() => response);
      const service = new EducationPlanPedagogicalSuggestionService(generator);

      await expect(service.generate(makeInput([opportunity]))).rejects.toBeInstanceOf(
        EducationPlanPedagogicalSuggestionGenerationInvalidError,
      );
    }
  });

  it('rejects provider output that attempts to return competency or target fields', async () => {
    const opportunity = makeOpportunity(0, 1);
    const generator = new FakePedagogicalSuggestionGenerator(() => ({
      items: [
        {
          ...makeGeneratedItem('opp-0'),
          componentCode: '1.9',
        },
      ],
    }));
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    await expect(service.generate(makeInput([opportunity]))).rejects.toBeInstanceOf(
      EducationPlanPedagogicalSuggestionGenerationInvalidError,
    );
  });

  it('rejects blank pedagogical fields from the provider', async () => {
    const opportunity = makeOpportunity(0, 1);
    const generator = new FakePedagogicalSuggestionGenerator(() => ({
      items: [
        {
          ...makeGeneratedItem('opp-0'),
          studentDigitalAction: '   ',
        },
      ],
    }));
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    await expect(service.generate(makeInput([opportunity]))).rejects.toBeInstanceOf(
      EducationPlanPedagogicalSuggestionGenerationInvalidError,
    );
  });

  it('rejects inconsistent grade-band context before calling AI', async () => {
    const generator = new FakePedagogicalSuggestionGenerator();
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    await expect(
      service.generate({
        ...makeInput([makeOpportunity(0, 1)]),
        gradeLevel: 8,
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalSuggestionContextInvalidError);

    expect(generator.inputs).toHaveLength(0);
  });

  it('rejects deterministic opportunities without YCCD provenance before calling AI', async () => {
    const invalidOpportunity = {
      ...makeOpportunity(0, 1),
      subjectRequirementRefs: [],
    };
    const generator = new FakePedagogicalSuggestionGenerator();
    const service = new EducationPlanPedagogicalSuggestionService(generator);

    await expect(service.generate(makeInput([invalidOpportunity]))).rejects.toBeInstanceOf(
      EducationPlanPedagogicalSuggestionContextInvalidError,
    );

    expect(generator.inputs).toHaveLength(0);
  });
});
