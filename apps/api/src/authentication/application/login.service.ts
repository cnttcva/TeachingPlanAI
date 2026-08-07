import type {
  CreateLoginSessionInput,
  LoginCandidate,
  LoginRepository,
} from './login.repository-port';
import type { PasswordVerifier } from './password-verifier-port';
import type { SessionTokenGenerator } from './session-token-generator-port';
import type { SessionTokenHasher } from './session-token-hasher-port';

export const LOGIN_SESSION_LIFETIME_MILLISECONDS = 8 * 60 * 60 * 1_000;

export interface LoginRequest {
  readonly email: string;
  readonly password: string;
  readonly schoolUnitCode: string;
}

export interface LoginResult {
  readonly sessionToken: string;
  readonly expiresAt: string;
}

export class LoginUnauthorizedError extends Error {
  constructor() {
    super('Invalid login credentials.');
    this.name = 'LoginUnauthorizedError';
  }
}

export class LoginForbiddenError extends Error {
  constructor() {
    super('Authenticated account is not allowed to access the selected school unit.');
    this.name = 'LoginForbiddenError';
  }
}

export class LoginSessionTokenGenerationError extends Error {
  constructor() {
    super('Generated session token is invalid.');
    this.name = 'LoginSessionTokenGenerationError';
  }
}

function isPrincipalForbidden(candidate: LoginCandidate): boolean {
  return (
    candidate.userStatus !== 'ACTIVE' ||
    candidate.schoolUnitStatus !== 'ACTIVE' ||
    candidate.membershipStatus !== 'ACTIVE' ||
    candidate.membershipEndedAt !== null
  );
}

export class LoginService {
  constructor(
    private readonly loginRepository: LoginRepository,
    private readonly passwordVerifier: PasswordVerifier,
    private readonly sessionTokenGenerator: SessionTokenGenerator,
    private readonly sessionTokenHasher: SessionTokenHasher,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async login(request: LoginRequest): Promise<LoginResult> {
    const normalizedEmail = request.email.trim().toLowerCase();
    const schoolUnitCode = request.schoolUnitCode.trim();

    if (
      normalizedEmail.length === 0 ||
      request.password.length === 0 ||
      schoolUnitCode.length === 0
    ) {
      throw new LoginUnauthorizedError();
    }

    const candidate = await this.loginRepository.findLoginCandidate(
      normalizedEmail,
      schoolUnitCode,
    );

    if (candidate === null || candidate.credentialStatus !== 'ACTIVE') {
      throw new LoginUnauthorizedError();
    }

    const passwordMatches = await this.passwordVerifier.verify(
      request.password,
      candidate.passwordHash,
    );

    if (!passwordMatches) {
      throw new LoginUnauthorizedError();
    }

    if (isPrincipalForbidden(candidate)) {
      throw new LoginForbiddenError();
    }

    const sessionToken = this.sessionTokenGenerator.generate();
    const tokenHash = this.sessionTokenHasher.hash(sessionToken);

    if (tokenHash === null) {
      throw new LoginSessionTokenGenerationError();
    }

    const createdAt = this.now();
    const expiresAt = new Date(createdAt.getTime() + LOGIN_SESSION_LIFETIME_MILLISECONDS);

    const session: CreateLoginSessionInput = {
      schoolUnitMembershipId: candidate.schoolUnitMembershipId,
      tokenHash,
      createdAt,
      expiresAt,
    };

    await this.loginRepository.createSession(session);

    return {
      sessionToken,
      expiresAt: expiresAt.toISOString(),
    };
  }
}
