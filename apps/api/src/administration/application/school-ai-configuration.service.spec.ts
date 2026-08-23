import {
  decryptSecretWithAes256Gcm,
  encryptSecretWithAes256Gcm,
} from '@teaching-plan-ai/security';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  CurrentContextRoleForbiddenError,
  type CurrentContextService,
} from '../../current-context/application/current-context.service';
import type { CurrentContext } from '../../current-context/application/current-context.types';
import type {
  SchoolAiConfigurationRecord,
  SchoolAiConfigurationRepository,
} from './school-ai-configuration.repository-port';
import {
  SchoolAiConfigurationForbiddenError,
  SchoolAiConfigurationService,
  SchoolAiConfigurationUnavailableError,
  SchoolAiConfigurationValidationError,
} from './school-ai-configuration.service';

const principal: AuthenticatedPrincipal = {
  sessionId: 'session-1',
  userId: '10000000-0000-4000-8000-000000000001',
  schoolUnitMembershipId:
    '10000000-0000-4000-8000-000000000002',
  schoolUnitId:
    '10000000-0000-4000-8000-000000000003',
};

const context: CurrentContext = {
  schoolUnit: {
    id: principal.schoolUnitId,
    code: 'DEV_SCHOOL',
    name: 'Trường phát triển',
    status: 'ACTIVE',
  },
  user: {
    id: principal.userId,
    email: 'admin@example.test',
    displayName: 'Admin',
    status: 'ACTIVE',
  },
  membership: {
    id: principal.schoolUnitMembershipId,
    status: 'ACTIVE',
    joinedAt: '2026-08-23T00:00:00.000Z',
  },
  roles: [
    {
      id: '10000000-0000-4000-8000-000000000004',
      code: 'SCHOOL_SYSTEM_ADMIN',
      name: 'Quản trị hệ thống nhà trường',
      status: 'ACTIVE',
    },
  ],
};

const encryptionKey = '11'.repeat(32);

function associatedData(): string {
  return `school-unit:${principal.schoolUnitId}:provider:GEMINI:v1`;
}

function makeStoredRecord(
  overrides: Partial<SchoolAiConfigurationRecord> = {},
): SchoolAiConfigurationRecord {
  const encryptedCredential =
    encryptSecretWithAes256Gcm({
      plaintext: 'existing-gemini-key',
      keyHex: encryptionKey,
      associatedData: associatedData(),
    });

  return {
    provider: 'GEMINI',
    model: 'gemini-3.6-flash',
    status: 'ACTIVE',
    encryptedCredential,
    revision: 4,
    updatedAt: new Date(
      '2026-08-23T01:02:03.000Z',
    ),
    ...overrides,
  };
}

function createHarness(
  key: string | undefined,
) {
  const repository: jest.Mocked<SchoolAiConfigurationRepository> = {
    read: jest.fn().mockResolvedValue(null),
    upsert: jest.fn(),
  };

  const requireAnyActiveRoleForIdentity =
    jest.fn().mockResolvedValue(context);

  const currentContextService = {
    requireAnyActiveRoleForIdentity,
  } as unknown as CurrentContextService;

  return {
    repository,
    requireAnyActiveRoleForIdentity,
    service: new SchoolAiConfigurationService(
      repository,
      currentContextService,
      key,
    ),
  };
}

describe('SchoolAiConfigurationService', () => {
  it('requires SCHOOL_SYSTEM_ADMIN and reads only authenticated school scope without exposing credential data', async () => {
    const harness = createHarness(encryptionKey);
    const stored = makeStoredRecord();

    harness.repository.read.mockResolvedValue(stored);

    const result =
      await harness.service.getConfiguration(principal);

    expect(
      harness.requireAnyActiveRoleForIdentity,
    ).toHaveBeenCalledWith(
      {
        schoolUnitMembershipId:
          principal.schoolUnitMembershipId,
        userId: principal.userId,
        schoolUnitId: principal.schoolUnitId,
      },
      ['SCHOOL_SYSTEM_ADMIN'],
    );

    expect(harness.repository.read).toHaveBeenCalledWith({
      schoolUnitId: principal.schoolUnitId,
      provider: 'GEMINI',
    });

    expect(result).toEqual({
      provider: 'GEMINI',
      configured: true,
      model: 'gemini-3.6-flash',
      status: 'ACTIVE',
      revision: 4,
      updatedAt: '2026-08-23T01:02:03.000Z',
    });

    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain(
      stored.encryptedCredential.ciphertext,
    );
    expect(serialized).not.toContain(
      stored.encryptedCredential.iv,
    );
    expect(serialized).not.toContain(
      stored.encryptedCredential.authTag,
    );
  });

  it('fails closed before repository access when administrator role is absent', async () => {
    const harness = createHarness(encryptionKey);

    harness.requireAnyActiveRoleForIdentity.mockRejectedValue(
      new CurrentContextRoleForbiddenError(),
    );

    await expect(
      harness.service.getConfiguration(principal),
    ).rejects.toBeInstanceOf(
      SchoolAiConfigurationForbiddenError,
    );

    expect(harness.repository.read).not.toHaveBeenCalled();
    expect(harness.repository.upsert).not.toHaveBeenCalled();
  });

  it('encrypts a new API key with school/provider AAD and never sends plaintext to repository', async () => {
    const harness = createHarness(encryptionKey);

    harness.repository.upsert.mockImplementation(
      async (input) => ({
        kind: 'CREATED',
        value: {
          provider: input.provider,
          model: input.model,
          status: input.status,
          encryptedCredential:
            input.encryptedCredential,
          revision: 1,
          updatedAt: new Date(
            '2026-08-23T02:00:00.000Z',
          ),
        },
      }),
    );

    await harness.service.updateConfiguration(
      principal,
      {
        model: ' gemini-3.6-flash ',
        status: 'ACTIVE',
        expectedRevision: null,
        apiKey: ' gemini-secret-value ',
      },
    );

    expect(harness.repository.upsert).toHaveBeenCalledTimes(1);

    const input =
      harness.repository.upsert.mock.calls[0]?.[0];

    expect(input).toBeDefined();

    if (input === undefined) {
      throw new Error('Missing repository input.');
    }

    expect(input.schoolUnitId).toBe(
      principal.schoolUnitId,
    );

    expect(input.model).toBe(
      'gemini-3.6-flash',
    );

    expect(
      input.encryptedCredential.ciphertext,
    ).not.toContain('gemini-secret-value');

    expect(
      decryptSecretWithAes256Gcm({
        encrypted: input.encryptedCredential,
        keyHex: encryptionKey,
        associatedData: associatedData(),
      }),
    ).toBe('gemini-secret-value');

    expect(JSON.stringify(input)).not.toContain(
      'gemini-secret-value',
    );
  });

  it('preserves existing encrypted credential when updating metadata without a new API key', async () => {
    const harness = createHarness(encryptionKey);
    const existing = makeStoredRecord();

    harness.repository.read.mockResolvedValue(existing);

    harness.repository.upsert.mockImplementation(
      async (input) => ({
        kind: 'UPDATED',
        value: {
          provider: input.provider,
          model: input.model,
          status: input.status,
          encryptedCredential:
            input.encryptedCredential,
          revision: 5,
          updatedAt: new Date(
            '2026-08-23T03:00:00.000Z',
          ),
        },
      }),
    );

    await harness.service.updateConfiguration(
      principal,
      {
        model: 'gemini-3.6-flash',
        status: 'DISABLED',
        expectedRevision: 4,
      },
    );

    const input =
      harness.repository.upsert.mock.calls[0]?.[0];

    expect(input?.encryptedCredential).toEqual(
      existing.encryptedCredential,
    );

    expect(input?.expectedRevision).toBe(4);
  });

  it('rejects client supplied schoolUnitId instead of trusting tenant scope from request body', async () => {
    const harness = createHarness(encryptionKey);

    await expect(
      harness.service.updateConfiguration(
        principal,
        {
          schoolUnitId:
            '20000000-0000-4000-8000-000000000001',
          model: 'gemini-3.6-flash',
          status: 'ACTIVE',
          expectedRevision: null,
          apiKey: 'gemini-secret-value',
        },
      ),
    ).rejects.toBeInstanceOf(
      SchoolAiConfigurationValidationError,
    );

    expect(harness.repository.read).not.toHaveBeenCalled();
    expect(harness.repository.upsert).not.toHaveBeenCalled();
  });

  it('fails closed when a new credential must be encrypted but deployment master key is absent', async () => {
    const harness = createHarness(undefined);

    await expect(
      harness.service.updateConfiguration(
        principal,
        {
          model: 'gemini-3.6-flash',
          status: 'ACTIVE',
          expectedRevision: null,
          apiKey: 'gemini-secret-value',
        },
      ),
    ).rejects.toBeInstanceOf(
      SchoolAiConfigurationUnavailableError,
    );

    expect(harness.repository.upsert).not.toHaveBeenCalled();
  });
});