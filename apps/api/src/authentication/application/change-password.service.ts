import { Buffer } from 'node:buffer';

import { hashPasswordWithScrypt } from '@teaching-plan-ai/security';

import type { AuthenticatedPrincipal } from './authenticated-principal';
import type { ChangePasswordRepository } from './change-password.repository-port';
import type { PasswordVerifier } from './password-verifier-port';

export interface ChangePasswordRequest {
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly confirmPassword: string;
}

type PasswordHasher = (password: string) => Promise<string>;

export class ChangePasswordValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ChangePasswordValidationError';
  }
}

export class ChangePasswordUnauthorizedError extends Error {
  constructor() {
    super('Mật khẩu hiện tại không chính xác.');
    this.name = 'ChangePasswordUnauthorizedError';
  }
}

export class ChangePasswordConflictError extends Error {
  constructor(message = 'Thông tin xác thực đã thay đổi. Vui lòng đăng nhập lại và thử lại.') {
    super(message);
    this.name = 'ChangePasswordConflictError';
  }
}

function validateRequest(request: ChangePasswordRequest): void {
  const currentPasswordBytes = Buffer.byteLength(request.currentPassword, 'utf8');

  if (currentPasswordBytes < 1 || currentPasswordBytes > 1_024) {
    throw new ChangePasswordValidationError(
      'Mật khẩu hiện tại phải có từ 1 đến 1024 byte UTF-8.',
    );
  }

  const newPasswordBytes = Buffer.byteLength(request.newPassword, 'utf8');

  if (newPasswordBytes < 8 || newPasswordBytes > 1_024) {
    throw new ChangePasswordValidationError('Mật khẩu mới phải có từ 8 đến 1024 byte UTF-8.');
  }

  if (request.confirmPassword !== request.newPassword) {
    throw new ChangePasswordValidationError('Xác nhận mật khẩu mới không khớp.');
  }

  if (request.newPassword === request.currentPassword) {
    throw new ChangePasswordValidationError('Mật khẩu mới phải khác mật khẩu hiện tại.');
  }
}

export class ChangePasswordService {
  constructor(
    private readonly repository: ChangePasswordRepository,
    private readonly passwordVerifier: PasswordVerifier,
    private readonly passwordHasher: PasswordHasher = hashPasswordWithScrypt,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async changePassword(
    principal: AuthenticatedPrincipal,
    request: ChangePasswordRequest,
  ): Promise<void> {
    validateRequest(request);

    const credential = await this.repository.readCredential(principal.userId);

    if (
      credential === null ||
      credential.status !== 'ACTIVE' ||
      credential.passwordAlgorithm !== 'SCRYPT'
    ) {
      throw new ChangePasswordConflictError();
    }

    const currentPasswordMatches = await this.passwordVerifier.verify(
      request.currentPassword,
      credential.passwordHash,
    );

    if (!currentPasswordMatches) {
      throw new ChangePasswordUnauthorizedError();
    }

    const passwordHash = await this.passwordHasher(request.newPassword);
    const result = await this.repository.replacePasswordAndRevokeSessions({
      userId: principal.userId,
      expectedCredentialRevision: credential.revision,
      passwordHash,
      changedAt: this.now(),
    });

    if (result !== 'UPDATED') {
      throw new ChangePasswordConflictError();
    }
  }
}
