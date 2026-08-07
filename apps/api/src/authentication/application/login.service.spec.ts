import type {
  CreateLoginSessionInput,
  LoginCandidate,
  LoginRepository,
} from './login.repository-port';
import {
  LOGIN_SESSION_LIFETIME_MILLISECONDS,
  LoginForbiddenError,
  LoginService,
  LoginSessionTokenGenerationError,
  LoginUnauthorizedError,
} from './login.service';
import type { PasswordVerifier } from './password-verifier-port';
import type { SessionTokenGenerator } from './session-token-generator-port';
import type { SessionTokenHasher } from './session-token-hasher-port';

describe('LoginService', () => {
  const now = new Date('2026-08-07T11:00:00.000Z');
  const sessionToken = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  const tokenHash = 'a'.repeat(64);

  const validCandidate: LoginCandidate = {
    userId: 'user-1',
    userStatus: 'ACTIVE',

    passwordHash: 'persisted-scrypt-hash',
    credentialStatus: 'ACTIVE',

    schoolUnitId: 'school-1',
    schoolUnitStatus: 'ACTIVE',

    schoolUnitMembershipId: 'membership-1',
    membershipStatus: 'ACTIVE',
    membershipEndedAt: null,
  };

  function createService(options?: {
    readonly candidate?: LoginCandidate | null;
    readonly passwordMatches?: boolean;
    readonly generatedToken?: string;
    readonly hashedToken?: string | null;
  }) {
    const candidate = options?.candidate === undefined ? validCandidate : options.candidate;

    const passwordMatches = options?.passwordMatches ?? true;
    const generatedToken = options?.generatedToken ?? sessionToken;
    const hashedToken = options?.hashedToken === undefined ? tokenHash : options.hashedToken;

    const findLoginCandidate = jest.fn(
      async (_normalizedEmail: string, _schoolUnitCode: string): Promise<LoginCandidate | null> =>
        candidate,
    );

    const createSession = jest.fn(
      async (_input: CreateLoginSessionInput): Promise<void> => undefined,
    );

    const verify = jest.fn(
      async (_password: string, _encodedHash: string): Promise<boolean> => passwordMatches,
    );

    const generate = jest.fn((): string => generatedToken);

    const hash = jest.fn((_token: string): string | null => hashedToken);

    const repository: LoginRepository = {
      findLoginCandidate,
      createSession,
    };

    const passwordVerifier: PasswordVerifier = {
      verify,
    };

    const tokenGenerator: SessionTokenGenerator = {
      generate,
    };

    const tokenHasher: SessionTokenHasher = {
      hash,
    };

    return {
      service: new LoginService(
        repository,
        passwordVerifier,
        tokenGenerator,
        tokenHasher,
        () => now,
      ),
      findLoginCandidate,
      createSession,
      verify,
      generate,
      hash,
    };
  }

  it('normalizes login identity, creates an eight-hour session, and returns the raw token once', async () => {
    const { service, findLoginCandidate, createSession, verify, generate, hash } = createService();

    await expect(
      service.login({
        email: '  ADMIN@Example.COM  ',
        password: ' password-with-spaces ',
        schoolUnitCode: '  DEV_SCHOOL  ',
      }),
    ).resolves.toEqual({
      sessionToken,
      expiresAt: '2026-08-07T19:00:00.000Z',
    });

    expect(findLoginCandidate).toHaveBeenCalledWith('admin@example.com', 'DEV_SCHOOL');

    expect(verify).toHaveBeenCalledWith(' password-with-spaces ', validCandidate.passwordHash);

    expect(generate).toHaveBeenCalledTimes(1);
    expect(hash).toHaveBeenCalledWith(sessionToken);

    expect(createSession).toHaveBeenCalledWith({
      schoolUnitMembershipId: 'membership-1',
      tokenHash,
      createdAt: now,
      expiresAt: new Date(now.getTime() + LOGIN_SESSION_LIFETIME_MILLISECONDS),
    });
  });

  it('rejects blank login input before repository access', async () => {
    const { service, findLoginCandidate, createSession } = createService();

    await expect(
      service.login({
        email: '   ',
        password: 'password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginUnauthorizedError);

    expect(findLoginCandidate).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('uses the same unauthorized outcome when no candidate exists', async () => {
    const { service, verify, createSession } = createService({
      candidate: null,
    });

    await expect(
      service.login({
        email: 'unknown@example.com',
        password: 'password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginUnauthorizedError);

    expect(verify).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('rejects a non-active credential without verifying its password', async () => {
    const { service, verify, createSession } = createService({
      candidate: {
        ...validCandidate,
        credentialStatus: 'RESET_REQUIRED',
      },
    });

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginUnauthorizedError);

    expect(verify).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('rejects an incorrect password without creating a session', async () => {
    const { service, createSession, generate } = createService({
      passwordMatches: false,
    });

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'wrong-password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginUnauthorizedError);

    expect(generate).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('forbids an inactive user only after a valid password is verified', async () => {
    const { service, verify, createSession } = createService({
      candidate: {
        ...validCandidate,
        userStatus: 'SUSPENDED',
      },
    });

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'correct-password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginForbiddenError);

    expect(verify).toHaveBeenCalledTimes(1);
    expect(createSession).not.toHaveBeenCalled();
  });

  it('forbids an inactive or ended membership', async () => {
    const { service, createSession } = createService({
      candidate: {
        ...validCandidate,
        membershipStatus: 'ENDED',
        membershipEndedAt: new Date('2026-08-07T10:00:00.000Z'),
      },
    });

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'correct-password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginForbiddenError);

    expect(createSession).not.toHaveBeenCalled();
  });

  it('forbids an inactive school unit', async () => {
    const { service, createSession } = createService({
      candidate: {
        ...validCandidate,
        schoolUnitStatus: 'SUSPENDED',
      },
    });

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'correct-password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginForbiddenError);

    expect(createSession).not.toHaveBeenCalled();
  });

  it('fails closed if the generated opaque token cannot be hashed', async () => {
    const { service, createSession } = createService({
      generatedToken: 'invalid-token',
      hashedToken: null,
    });

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'correct-password',
        schoolUnitCode: 'DEV_SCHOOL',
      }),
    ).rejects.toBeInstanceOf(LoginSessionTokenGenerationError);

    expect(createSession).not.toHaveBeenCalled();
  });
});
