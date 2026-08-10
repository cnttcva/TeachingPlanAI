import { GoogleGenAI } from '@google/genai';

import type {
  PedagogicalSuggestionGenerator,
  PedagogicalSuggestionGeneratorInput,
} from '../application/pedagogical-suggestion-generator-port';

interface GeminiStringSchema {
  type: 'string';
  description: string;
}

interface GeminiPedagogicalResponseSchema {
  type: 'object';
  properties: {
    integrationSuggestion: GeminiStringSchema;
    learningActivity: GeminiStringSchema;
    studentDigitalAction: GeminiStringSchema;
    productEvidence: GeminiStringSchema;
    assessmentSuggestion: GeminiStringSchema;
    rationale: GeminiStringSchema;
  };
  required: string[];
}

export interface GeminiInteractionCreateRequest {
  model: string;
  input: string;
  response_format: {
    type: 'text';
    mime_type: 'application/json';
    schema: GeminiPedagogicalResponseSchema;
  };
}

export interface GeminiInteractionCreateResponse {
  output_text: string | undefined;
}

export interface GeminiInteractionsClient {
  create(request: GeminiInteractionCreateRequest): Promise<GeminiInteractionCreateResponse>;
}

export interface GeminiPedagogicalSuggestionGeneratorOptions {
  readonly apiKey: string;
  readonly model: string;
}

export class GeminiPedagogicalSuggestionConfigurationError extends Error {
  constructor(message: string) {
    super(message);

    this.name = 'GeminiPedagogicalSuggestionConfigurationError';
  }
}

export class GeminiPedagogicalSuggestionResponseInvalidError extends Error {
  constructor() {
    super('Gemini returned an invalid pedagogical suggestion response.');

    this.name = 'GeminiPedagogicalSuggestionResponseInvalidError';
  }
}

const pedagogicalResponseSchema: GeminiPedagogicalResponseSchema = {
  type: 'object',

  properties: {
    integrationSuggestion: {
      type: 'string',
      description:
        'Đề xuất ngắn gọn cách tích hợp năng lực số vào đúng mục tiêu và nội dung bài học.',
    },

    learningActivity: {
      type: 'string',
      description: 'Hoạt động học tập cụ thể do giáo viên tổ chức để học sinh thực hiện nhiệm vụ.',
    },

    studentDigitalAction: {
      type: 'string',
      description:
        'Hành động số cụ thể mà chính học sinh phải trực tiếp thực hiện và có thể quan sát được.',
    },

    productEvidence: {
      type: 'string',
      description:
        'Sản phẩm hoặc minh chứng học tập quan sát được để chứng minh học sinh đã thực hiện năng lực số.',
    },

    assessmentSuggestion: {
      type: 'string',
      description:
        'Cách đánh giá ngắn gọn, khả thi và gắn trực tiếp với sản phẩm hoặc minh chứng học tập.',
    },

    rationale: {
      type: 'string',
      description:
        'Giải thích ngắn gọn vì sao phương án tích hợp phù hợp với bài học, ứng viên năng lực số và điều kiện thực tế.',
    },
  },

  required: [
    'integrationSuggestion',
    'learningActivity',
    'studentDigitalAction',
    'productEvidence',
    'assessmentSuggestion',
    'rationale',
  ],
};

function normalizeConfigurationValue(value: string, variable: string): string {
  const normalized = value.trim();

  if (normalized.length === 0) {
    throw new GeminiPedagogicalSuggestionConfigurationError(`${variable} must not be blank.`);
  }

  return normalized;
}

function buildPrompt(input: PedagogicalSuggestionGeneratorInput): string {
  return [
    'Bạn là trợ lý thiết kế hoạt động dạy học THCS của Teaching Plan AI.',
    '',
    'NHIỆM VỤ:',
    'Đề xuất cách tích hợp sư phạm cho đúng ỨNG VIÊN NĂNG LỰC SỐ đã được hệ thống xác định bên dưới.',
    '',
    'RÀNG BUỘC BẮT BUỘC:',
    '1. Không tạo, sửa, thay thế, suy đoán hoặc lựa chọn thêm bất kỳ mã năng lực số nào.',
    '2. Không đề xuất năng lực số ngoài ứng viên đã được cung cấp.',
    '3. Học sinh phải trực tiếp thực hiện hành động số; giáo viên thao tác thay không được xem là năng lực số của học sinh.',
    '4. Phương án phải khả thi với điều kiện thực tế của lớp và nhà trường.',
    '5. Phải có sản phẩm hoặc minh chứng quan sát được.',
    '6. Nội dung trả về chỉ gồm sáu trường sư phạm được yêu cầu bởi JSON Schema.',
    '7. Không đưa dữ liệu cá nhân, mật khẩu hoặc thông tin nhạy cảm vào nhiệm vụ học tập.',
    '',
    'THÔNG TIN KẾ HOẠCH:',
    `Môn học: ${input.subjectName}`,
    `Khối lớp: ${input.gradeLevel}`,
    '',
    'NỘI DUNG KẾ HOẠCH:',
    input.contentText,
    '',
    'ĐIỀU KIỆN THỰC TẾ:',
    JSON.stringify(input.conditions, null, 2),
    '',
    'ỨNG VIÊN NĂNG LỰC SỐ ĐÃ ĐƯỢC XÁC ĐỊNH:',
    JSON.stringify(input.candidate, null, 2),
    '',
    'QUY TẮC ÁNH XẠ:',
    JSON.stringify(input.mappingRules, null, 2),
  ].join('\n');
}

export class GeminiPedagogicalSuggestionGenerator implements PedagogicalSuggestionGenerator {
  constructor(
    private readonly client: GeminiInteractionsClient,
    private readonly model: string,
  ) {
    normalizeConfigurationValue(model, 'Gemini model');
  }

  async generate(input: PedagogicalSuggestionGeneratorInput): Promise<unknown> {
    const interaction = await this.client.create({
      model: this.model.trim(),

      input: buildPrompt(input),

      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: pedagogicalResponseSchema,
      },
    });

    const outputText = interaction.output_text;

    if (typeof outputText !== 'string' || outputText.trim().length === 0) {
      throw new GeminiPedagogicalSuggestionResponseInvalidError();
    }

    try {
      return JSON.parse(outputText);
    } catch {
      throw new GeminiPedagogicalSuggestionResponseInvalidError();
    }
  }
}

export function createGeminiPedagogicalSuggestionGenerator(
  options: GeminiPedagogicalSuggestionGeneratorOptions,
): GeminiPedagogicalSuggestionGenerator {
  const apiKey = normalizeConfigurationValue(options.apiKey, 'GEMINI_API_KEY');
  const model = normalizeConfigurationValue(options.model, 'GEMINI_MODEL');

  const sdk = new GoogleGenAI({
    apiKey,
  });

  const client: GeminiInteractionsClient = {
    async create(request): Promise<GeminiInteractionCreateResponse> {
      const interaction = await sdk.interactions.create(request);

      return {
        output_text: interaction.output_text,
      };
    },
  };

  return new GeminiPedagogicalSuggestionGenerator(client, model);
}
