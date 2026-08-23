import type {
  SchoolAiConfiguration,
  SchoolAiConfigurationStatus,
  UpdateSchoolAiConfigurationRequest,
} from '@teaching-plan-ai/contracts';
import {
  encryptSecretWithAes256Gcm,
  type EncryptedSecretV1,
} from '@teaching-plan-ai/security';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { CurrentContextIdentity } from '../../current-context/application/current-context.repository-port';
import {
  CurrentContextNotFoundError,
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { CurrentContext } from '../../current-context/application/current-context.types';
import type {
  SchoolAiConfigurationRecord,
  SchoolAiConfigurationRepository,
} from './school-ai-configuration.repository-port';

const allowedRequestKeys = new Set([
  'model',
  'status',
  'expectedRevision',
  'apiKey',
]);

export class SchoolAiConfigurationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SchoolAiConfigurationValidationError';
  }
}

export class SchoolAiConfigurationForbiddenError extends Error {
  constructor() {
    super('Không có quyền quản trị cấu hình AI của đơn vị trường học này.');
    this.name = 'SchoolAiConfigurationForbiddenError';
  }
}

export class SchoolAiConfigurationConflictError extends Error {
  constructor() {
    super('Cấu hình AI đã thay đổi. Vui lòng tải lại dữ liệu trước khi lưu.');
    this.name = 'SchoolAiConfigurationConflictError';
  }
}

export class SchoolAiConfigurationUnavailableError extends Error {
  constructor() {
    super('Hệ thống chưa có khóa bảo mật để mã hóa thông tin xác thực AI.');
    this.name = 'SchoolAiConfigurationUnavailableError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function toIdentity(
  principal: AuthenticatedPrincipal,
): CurrentContextIdentity {
  return {
    schoolUnitMembershipId: principal.schoolUnitMembershipId,
    userId: principal.userId,
    schoolUnitId: principal.schoolUnitId,
  };
}

function readModel(value: unknown): string {
  if (typeof value !== 'string') {
    throw new SchoolAiConfigurationValidationError(
      'Model AI không hợp lệ.',
    );
  }

  const model = value.trim();

  if (model.length < 1 || model.length > 128) {
    throw new SchoolAiConfigurationValidationError(
      'Model AI phải có độ dài từ 1 đến 128 ký tự.',
    );
  }

  return model;
}

function readStatus(
  value: unknown,
): SchoolAiConfigurationStatus {
  if (value === 'ACTIVE' || value === 'DISABLED') {
    return value;
  }

  throw new SchoolAiConfigurationValidationError(
    'Trạng thái cấu hình AI không hợp lệ.',
  );
}

function readExpectedRevision(
  request: Record<string, unknown>,
): number | null {
  if (
    !Object.prototype.hasOwnProperty.call(
      request,
      'expectedRevision',
    )
  ) {
    throw new SchoolAiConfigurationValidationError(
      'Thiếu expectedRevision.',
    );
  }

  const value = request['expectedRevision'];

  if (value === null) {
    return null;
  }

  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 1
  ) {
    throw new SchoolAiConfigurationValidationError(
      'expectedRevision phải là số nguyên dương hoặc null.',
    );
  }

  return value;
}

function readOptionalApiKey(
  request: Record<string, unknown>,
): string | undefined {
  if (
    !Object.prototype.hasOwnProperty.call(
      request,
      'apiKey',
    )
  ) {
    return undefined;
  }

  const value = request['apiKey'];

  if (typeof value !== 'string') {
    throw new SchoolAiConfigurationValidationError(
      'API key AI không hợp lệ.',
    );
  }

  const apiKey = value.trim();

  if (apiKey.length < 1 || apiKey.length > 4096) {
    throw new SchoolAiConfigurationValidationError(
      'API key AI không hợp lệ.',
    );
  }

  return apiKey;
}

function readUpdateRequest(
  value: unknown,
): UpdateSchoolAiConfigurationRequest {
  if (!isRecord(value)) {
    throw new SchoolAiConfigurationValidationError(
      'Payload cấu hình AI không hợp lệ.',
    );
  }

  for (const key of Object.keys(value)) {
    if (!allowedRequestKeys.has(key)) {
      throw new SchoolAiConfigurationValidationError(
        `Trường dữ liệu không được hỗ trợ: ${key}.`,
      );
    }
  }

  const apiKey = readOptionalApiKey(value);

  return {
    model: readModel(value['model']),
    status: readStatus(value['status']),
    expectedRevision: readExpectedRevision(value),
    ...(apiKey === undefined ? {} : { apiKey }),
  };
}

function toPublicConfiguration(
  record: SchoolAiConfigurationRecord | null,
): SchoolAiConfiguration {
  if (record === null) {
    return {
      provider: 'GEMINI',
      configured: false,
      model: null,
      status: null,
      revision: null,
      updatedAt: null,
    };
  }

  return {
    provider: record.provider,
    configured: true,
    model: record.model,
    status: record.status,
    revision: record.revision,
    updatedAt: record.updatedAt.toISOString(),
  };
}

function buildCredentialAssociatedData(
  schoolUnitId: string,
): string {
  return `school-unit:${schoolUnitId}:provider:GEMINI:v1`;
}

export class SchoolAiConfigurationService {
  constructor(
    private readonly repository: SchoolAiConfigurationRepository,
    private readonly currentContextService: CurrentContextService,
    private readonly credentialEncryptionKeyHex: string | undefined,
  ) {}

  private async requireSchoolSystemAdmin(
    principal: AuthenticatedPrincipal,
  ): Promise<CurrentContext> {
    try {
      const context =
        await this.currentContextService.requireAnyActiveRoleForIdentity(
          toIdentity(principal),
          ['SCHOOL_SYSTEM_ADMIN'],
        );

      if (
        context.schoolUnit.id !== principal.schoolUnitId ||
        context.membership.id !== principal.schoolUnitMembershipId ||
        context.user.id !== principal.userId
      ) {
        throw new SchoolAiConfigurationForbiddenError();
      }

      return context;
    } catch (error) {
      if (
        error instanceof CurrentContextNotFoundError ||
        error instanceof CurrentContextRoleForbiddenError
      ) {
        throw new SchoolAiConfigurationForbiddenError();
      }

      throw error;
    }
  }

  async getConfiguration(
    principal: AuthenticatedPrincipal,
  ): Promise<SchoolAiConfiguration> {
    const context =
      await this.requireSchoolSystemAdmin(principal);

    const record = await this.repository.read({
      schoolUnitId: context.schoolUnit.id,
      provider: 'GEMINI',
    });

    return toPublicConfiguration(record);
  }

  async updateConfiguration(
    principal: AuthenticatedPrincipal,
    request: unknown,
  ): Promise<SchoolAiConfiguration> {
    const context =
      await this.requireSchoolSystemAdmin(principal);

    const input = readUpdateRequest(request);

    const existing = await this.repository.read({
      schoolUnitId: context.schoolUnit.id,
      provider: 'GEMINI',
    });

    let encryptedCredential: EncryptedSecretV1;

    if (input.apiKey !== undefined) {
      if (this.credentialEncryptionKeyHex === undefined) {
        throw new SchoolAiConfigurationUnavailableError();
      }

      encryptedCredential =
        encryptSecretWithAes256Gcm({
          plaintext: input.apiKey,
          keyHex: this.credentialEncryptionKeyHex,
          associatedData: buildCredentialAssociatedData(
            context.schoolUnit.id,
          ),
        });
    } else {
      if (existing === null) {
        throw new SchoolAiConfigurationValidationError(
          'Phải cung cấp API key khi cấu hình AI lần đầu.',
        );
      }

      encryptedCredential =
        existing.encryptedCredential;
    }

    const result = await this.repository.upsert({
      schoolUnitId: context.schoolUnit.id,
      provider: 'GEMINI',
      model: input.model,
      status: input.status,
      encryptedCredential,
      expectedRevision: input.expectedRevision,
    });

    if (result.kind === 'STALE') {
      throw new SchoolAiConfigurationConflictError();
    }

    return toPublicConfiguration(result.value);
  }
}