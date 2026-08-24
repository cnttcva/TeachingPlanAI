import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencyComponentCandidate,
} from '@teaching-plan-ai/contracts';

import type { PedagogicalSuggestionGeneratorInput } from '../application/pedagogical-suggestion-generator-port';
import {
  createGeminiPedagogicalSuggestionGenerator,
  GeminiPedagogicalSuggestionConfigurationError,
  GeminiPedagogicalSuggestionGenerator,
  GeminiPedagogicalSuggestionResponseInvalidError,
  type GeminiInteractionCreateRequest,
  type GeminiInteractionCreateResponse,
  type GeminiInteractionsClient,
} from './gemini-pedagogical-suggestion-generator';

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
      description:
        'Thực hiện được rõ ràng và theo quy trình các tìm kiếm để tìm dữ liệu, thông tin và nội dung trong môi trường số.',
      gradeBand: '6-7',
      proficiencyLevel: 'TC1',
      sourceReference: 'THCS-v1.0',
    },
  ],
};

const generatorInput: PedagogicalSuggestionGeneratorInput = {
  subjectName: 'Tin học',

  gradeLevel: 6,

  conditions,

  frameworkVersion: '1.0',

  mappingRules: [
    'Học sinh phải trực tiếp thực hiện hành động số.',
    'Mỗi mã phải có sản phẩm hoặc minh chứng quan sát được.',
  ],

  opportunities: [
    {
      opportunityKey: 'opp-0',
      target: {
        kind: 'PL3_DISTRIBUTION',
        distributionIndex: 1,
        lessonNameSnapshot: 'Bài 2. Tìm kiếm thông tin',
      },
      subjectRequirementRefs: ['TH6-A1-R1'],
      candidate,
    },
  ],
};

const generatedContent = {
  items: [
    {
      opportunityKey: 'opp-0',
      integrationSuggestion:
        'Tích hợp nhiệm vụ tìm kiếm và lựa chọn nguồn thông tin vào hoạt động học tập.',
      learningActivity:
        'Học sinh làm việc theo nhóm để xác định từ khóa, tìm kiếm và đối chiếu các nguồn thông tin.',
      studentDigitalAction:
        'Học sinh trực tiếp nhập từ khóa, mở kết quả và lọc nguồn phù hợp với nhiệm vụ.',
      productEvidence: 'Bảng ghi từ khóa, nguồn được lựa chọn và lý do lựa chọn của nhóm.',
      assessmentSuggestion:
        'Đánh giá tính phù hợp của từ khóa, nguồn thông tin và căn cứ lựa chọn.',
      rationale:
        'Phương án tạo hành động số trực tiếp và sản phẩm quan sát được trong điều kiện thiết bị dùng chung.',
    },
  ],
};

class FakeGeminiInteractionsClient implements GeminiInteractionsClient {
  readonly requests: GeminiInteractionCreateRequest[] = [];

  constructor(private readonly response: GeminiInteractionCreateResponse) {}

  async create(request: GeminiInteractionCreateRequest): Promise<GeminiInteractionCreateResponse> {
    this.requests.push(request);

    return this.response;
  }
}

describe('GeminiPedagogicalSuggestionGenerator', () => {
  it('sends one structured batch response schema with correlation key and six pedagogical fields', async () => {
    const client = new FakeGeminiInteractionsClient({
      output_text: JSON.stringify(generatedContent),
    });

    const generator = new GeminiPedagogicalSuggestionGenerator(client, 'gemini-3.6-flash');

    const result = await generator.generate(generatorInput);

    expect(result).toEqual(generatedContent);
    expect(client.requests).toHaveLength(1);

    const request = client.requests[0];

    expect(request?.model).toBe('gemini-3.6-flash');
    expect(request?.response_format.type).toBe('text');
    expect(request?.response_format.mime_type).toBe('application/json');
    expect(Object.keys(request?.response_format.schema.properties ?? {})).toEqual(['items']);

    const itemSchema = request?.response_format.schema.properties.items.items;

    expect(Object.keys(itemSchema?.properties ?? {}).sort()).toEqual(
      [
        'assessmentSuggestion',
        'integrationSuggestion',
        'learningActivity',
        'opportunityKey',
        'productEvidence',
        'rationale',
        'studentDigitalAction',
      ].sort(),
    );

    expect(itemSchema?.required.sort()).toEqual(
      [
        'assessmentSuggestion',
        'integrationSuggestion',
        'learningActivity',
        'opportunityKey',
        'productEvidence',
        'rationale',
        'studentDigitalAction',
      ].sort(),
    );

    expect(itemSchema?.properties).not.toHaveProperty('suggestedDistributionIndex');
  });

  it('places only fixed deterministic opportunities and feasibility context in the prompt', async () => {
    const client = new FakeGeminiInteractionsClient({
      output_text: JSON.stringify(generatedContent),
    });

    const generator = new GeminiPedagogicalSuggestionGenerator(client, 'gemini-3.6-flash');

    await generator.generate(generatorInput);

    const prompt = client.requests[0]?.input ?? '';

    expect(prompt).toContain('Không lựa chọn bài học đích');
    expect(prompt).toContain('"opportunityKey": "opp-0"');
    expect(prompt).toContain('"componentCode": "1.1"');
    expect(prompt).toContain('"code": "1.1.TC1b"');
    expect(prompt).toContain('"subjectRequirementRefs"');
    expect(prompt).toContain('"distributionIndex": 1');
    expect(prompt).toContain('"studentDeviceAccess": "SHARED"');

    expect(prompt).not.toContain('DANH SÁCH BÀI HỌC ĐÍCH HỢP LỆ');
    expect(prompt).not.toContain('suggestedDistributionIndex');
    expect(generatorInput).not.toHaveProperty('contentText');
    expect(generatorInput).not.toHaveProperty('distributionTargets');
  });

  it('rejects an empty Gemini output before it reaches the application validator', async () => {
    const client = new FakeGeminiInteractionsClient({
      output_text: '   ',
    });

    const generator = new GeminiPedagogicalSuggestionGenerator(client, 'gemini-3.6-flash');

    await expect(generator.generate(generatorInput)).rejects.toBeInstanceOf(
      GeminiPedagogicalSuggestionResponseInvalidError,
    );
  });

  it('rejects malformed JSON before it reaches the application validator', async () => {
    const client = new FakeGeminiInteractionsClient({
      output_text: '{invalid-json',
    });

    const generator = new GeminiPedagogicalSuggestionGenerator(client, 'gemini-3.6-flash');

    await expect(generator.generate(generatorInput)).rejects.toBeInstanceOf(
      GeminiPedagogicalSuggestionResponseInvalidError,
    );
  });

  it('rejects a blank Gemini model without making a request', () => {
    const client = new FakeGeminiInteractionsClient({
      output_text: JSON.stringify(generatedContent),
    });

    expect(() => new GeminiPedagogicalSuggestionGenerator(client, '   ')).toThrow(
      GeminiPedagogicalSuggestionConfigurationError,
    );

    expect(client.requests).toHaveLength(0);
  });

  it('rejects a blank Gemini API key before creating a usable provider', () => {
    expect(() =>
      createGeminiPedagogicalSuggestionGenerator({
        apiKey: '   ',
        model: 'gemini-3.6-flash',
      }),
    ).toThrow(GeminiPedagogicalSuggestionConfigurationError);
  });
});
